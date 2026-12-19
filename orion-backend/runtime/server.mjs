import http from 'node:http';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export function loadConfig(env = process.env) {
  return {
    port: Number(env.PORT || 8787),
    host: env.HOST || '0.0.0.0',
    falKey: (env.FAL_KEY || '').trim(),
    appToken: (env.ORION_APP_TOKEN || '').trim(),
    allowedOrigins: (env.ALLOWED_ORIGINS || '*').split(',').map((s) => s.trim()).filter(Boolean),
    llmEndpoint: env.ORION_LLM_ENDPOINT || 'openrouter/router/openai/v1/chat/completions',
    llmModel: env.ORION_LLM_MODEL || 'google/gemini-2.5-flash',
    sttEndpoint: env.ORION_STT_ENDPOINT || 'fal-ai/wizper',
    ttsEndpoint: env.ORION_TTS_ENDPOINT || 'fal-ai/elevenlabs/tts/turbo-v2.5',
    dailyMaxRequests: Math.max(1, Number(env.DAILY_MAX_REQUESTS || 250)),
    dailyMaxUsd: Math.max(0.01, Number(env.DAILY_MAX_USD || 2.5)),
    maxAudioUploadBytes: Math.max(1024, Number(env.MAX_AUDIO_UPLOAD_BYTES || 10 * 1024 * 1024)),
    usageFilePath: env.USAGE_FILE_PATH || './data/usage.json',
  };
}

export function redactSecrets(input, extraSecrets = []) {
  let output = String(input ?? '');
  for (const secret of extraSecrets) {
    if (secret && secret.length >= 6) output = output.split(secret).join('[REDACTED]');
  }
  return output
    .replace(/Key\s+[A-Za-z0-9_:\-]{12,}/gi, 'Key [REDACTED]')
    .replace(/Bearer\s+[A-Za-z0-9_.\-]{12,}/gi, 'Bearer [REDACTED]')
    .replace(/fal_[A-Za-z0-9_\-]{12,}/gi, '[REDACTED_FAL_KEY]');
}

const ARABIC_SCRIPT_RE = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/;
const DARIJA_MARKERS = [
  'واش', 'راني', 'راك', 'راكي', 'ديال', 'نتاع', 'تاع', 'بزاف', 'شوية', 'مليح',
  'كاش', 'وين', 'علاش', 'كيفاش', 'ندير', 'نحب', 'ماكانش', 'لاباس', 'صحيت', 'يعيشك',
  'wesh', 'rani', 'rak', 'bzzaf', 'bzaf', 'mli7', 'mlih', 'kifech', 'kifach', 'wach',
  'labas', 'sahit', 'ya3tik', 'ma3lich', 'chwiya', 'nta3', 'dyal', 'algeria', 'dzair',
];
const FRENCH_MARKERS = [
  'bonjour', 'salut', 'merci', 'comment', 'pouvez', 'je suis', 'est-ce', 'avec',
  'pourquoi', 'maison', 'temps', 'très', 'mais', 'dans', 'une', 'des', 'parler',
];

export function detectLanguage(text) {
  const sample = (text || '').trim();
  if (!sample) return 'en';
  const lower = sample.toLowerCase();
  if (ARABIC_SCRIPT_RE.test(sample)) {
    return DARIJA_MARKERS.some((m) => sample.includes(m) || lower.includes(m)) ? 'dz' : 'ar';
  }
  const latinDarija = DARIJA_MARKERS.filter((m) => /^[a-z0-9]+$/i.test(m) && new RegExp(`\\b${m}\\b`, 'i').test(lower)).length;
  if (latinDarija >= 2) return 'dz';
  const frHits = FRENCH_MARKERS.filter((m) => lower.includes(m)).length;
  if (/[àâçéèêëîïôùûüÿœ]/i.test(sample) || frHits >= 2) return 'fr';
  return 'en';
}

export function isRtlLanguage(lang) {
  return lang === 'ar' || lang === 'dz';
}

export function estimateTtsUsd(endpoint, charCount) {
  const per1k = endpoint.includes('eleven-v3')
    ? 0.1
    : endpoint.includes('turbo-v2.5')
      ? 0.05
      : endpoint.includes('chatterboxhd')
        ? 0.04
        : endpoint.includes('chatterbox')
          ? 0.025
          : 0.05;
  return Number(((Math.max(0, charCount) / 1000) * per1k).toFixed(6));
}

export const VERIFIED_FAL_MODELS = [
  { id: 'openrouter/router/openai/v1/chat/completions', role: 'llm', label: 'OpenRouter LLM Router (google/gemini-2.5-flash)', pricingNote: 'Token-based via fal.ai; returns usage.cost' },
  { id: 'fal-ai/wizper', role: 'stt', label: 'Wizper (Whisper v3 Large, fal.ai optimized)', pricingNote: 'Compute-based on fal.ai' },
  { id: 'fal-ai/elevenlabs/tts/turbo-v2.5', role: 'tts', label: 'ElevenLabs TTS Turbo v2.5', pricingNote: '$0.05 / 1,000 chars' },
  { id: 'fal-ai/elevenlabs/tts/eleven-v3', role: 'tts', label: 'ElevenLabs Eleven v3', pricingNote: '$0.10 / 1,000 chars' },
  { id: 'fal-ai/chatterbox/text-to-speech/multilingual', role: 'tts', label: 'Chatterbox Multilingual TTS', pricingNote: '$0.025 / 1,000 chars (base); $0.04 (HD)' },
];

export function buildSystemPrompt(companion) {
  const name = (companion.aiName || 'ORION').trim();
  const langMap = {
    auto: 'Reply in the same language and register the user used (Arabic, Algerian Darija, French, or English).',
    ar: 'Respond in natural, fluent Modern Standard Arabic.',
    dz: 'Respond in natural, respectful Algerian Arabic (الدارجة الجزائرية).',
    en: 'Respond in clear, natural English.',
    fr: 'Respond in natural, idiomatic French.',
  };
  return `You are ${name}, a personal AI companion. Be intelligent, direct, thoughtful, honest when uncertain, and never sycophantic. ${langMap[companion.language || 'auto']}`;
}

export function createOrionServer(options = {}) {
  const config = options.config || loadConfig();
  const fetchImpl = options.fetchImpl || globalThis.fetch;
  let entries = [];

  try {
    if (fs.existsSync(config.usageFilePath)) {
      const parsed = JSON.parse(fs.readFileSync(config.usageFilePath, 'utf8'));
      if (Array.isArray(parsed.entries)) entries = parsed.entries.slice(-2000);
    }
  } catch {
    entries = [];
  }

  function saveUsage() {
    try {
      fs.mkdirSync(path.dirname(config.usageFilePath), { recursive: true });
      fs.writeFileSync(config.usageFilePath, JSON.stringify({ entries: entries.slice(-2000) }, null, 2));
    } catch {
      // Ignore non-fatal disk write error
    }
  }

  function assertBudget() {
    const today = new Date().toISOString().slice(0, 10);
    const todays = entries.filter((e) => e.timestamp.startsWith(today) && e.ok);
    const usd = todays.reduce((s, e) => s + e.estimatedUsd, 0);
    if (todays.length >= config.dailyMaxRequests || usd >= config.dailyMaxUsd) {
      const err = new Error('Daily usage or budget limit reached.');
      err.statusCode = 429;
      err.code = 'BUDGET_EXCEEDED';
      throw err;
    }
  }

  function recordUsage(entry) {
    const full = { ...entry, id: crypto.randomUUID(), timestamp: new Date().toISOString() };
    entries.push(full);
    saveUsage();
    return full;
  }

  function sendJson(res, status, body) {
    res.statusCode = status;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify(body));
  }

  function requireFalKey() {
    if (!config.falKey) {
      const err = new Error('FAL_KEY is not configured on the server.');
      err.statusCode = 503;
      err.code = 'FAL_KEY_MISSING';
      throw err;
    }
    return { Authorization: `Key ${config.falKey}`, 'Content-Type': 'application/json' };
  }

  function checkAuth(req) {
    if (!config.appToken) return true;
    const h = req.headers.authorization || '';
    const token = h.startsWith('Bearer ') ? h.slice(7).trim() : '';
    if (!token || token.length !== config.appToken.length) return false;
    return crypto.timingSafeEqual(Buffer.from(token), Buffer.from(config.appToken));
  }

  async function readBody(req, maxBytes = 1024 * 1024) {
    const chunks = [];
    let size = 0;
    for await (const c of req) {
      const b = Buffer.isBuffer(c) ? c : Buffer.from(c);
      size += b.length;
      if (size > maxBytes) {
        const err = new Error('Payload too large');
        err.statusCode = 413;
        throw err;
      }
      chunks.push(b);
    }
    return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
  }

  return http.createServer(async (req, res) => {
    res.setHeader('Access-Control-Allow-Origin', config.allowedOrigins.includes('*') ? '*' : config.allowedOrigins[0] || '');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');

    if (req.method === 'OPTIONS') {
      res.statusCode = 204;
      res.end();
      return;
    }

    const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);

    if (req.method === 'GET' && url.pathname === '/health') {
      sendJson(res, 200, {
        status: 'ok',
        service: 'orion-backend',
        falKeyConfigured: Boolean(config.falKey),
        llmModel: config.llmModel,
        sttEndpoint: config.sttEndpoint,
        ttsEndpoint: config.ttsEndpoint,
      });
      return;
    }

    if (!checkAuth(req)) {
      sendJson(res, 401, { error: 'Unauthorized', code: 'UNAUTHORIZED' });
      return;
    }

    try {
      if (req.method === 'GET' && url.pathname === '/v1/models') {
        sendJson(res, 200, { models: VERIFIED_FAL_MODELS });
        return;
      }

      if (req.method === 'GET' && url.pathname === '/v1/usage') {
        const today = new Date().toISOString().slice(0, 10);
        const okToday = entries.filter((e) => e.timestamp.startsWith(today) && e.ok);
        sendJson(res, 200, {
          date: today,
          requestsToday: okToday.length,
          dailyMaxRequests: config.dailyMaxRequests,
          estimatedUsdToday: Number(okToday.reduce((s, e) => s + e.estimatedUsd, 0).toFixed(6)),
          dailyMaxUsd: config.dailyMaxUsd,
          totalRequests: entries.length,
          totalErrors: entries.filter((e) => !e.ok).length,
          falKeyConfigured: Boolean(config.falKey),
        });
        return;
      }

      if (req.method === 'POST' && url.pathname === '/v1/chat') {
        assertBudget();
        const body = await readBody(req, 1024 * 1024);
        const history = (body.messages || []).filter((m) => (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string' && m.content.trim());
        if (history.length === 0) {
          sendJson(res, 400, { error: 'messages required', code: 'BAD_REQUEST' });
          return;
        }
        const headers = requireFalKey();
        const lastUser = [...history].reverse().find((m) => m.role === 'user')?.content || '';
        const detected = detectLanguage(lastUser);
        const lang = body.companion?.language && body.companion.language !== 'auto' ? body.companion.language : detected;
        const messages = [{ role: 'system', content: buildSystemPrompt({ ...body.companion, language: lang }) }, ...history.slice(-24)];
        const start = Date.now();
        const upstream = await fetchImpl('https://fal.run/openrouter/router/openai/v1/chat/completions', {
          method: 'POST',
          headers,
          body: JSON.stringify({ model: body.companion?.llmModel || config.llmModel, messages, temperature: 0.65, stream: false }),
        });
        if (!upstream.ok) {
          const errText = redactSecrets(await upstream.text(), [config.falKey, config.appToken]);
          recordUsage({ type: 'llm', endpoint: config.llmEndpoint, estimatedUsd: 0, ok: false, latencyMs: Date.now() - start });
          sendJson(res, upstream.status === 401 ? 401 : 502, { error: `fal.ai error: ${errText}`, code: 'FAL_UPSTREAM_ERROR' });
          return;
        }
        const data = await upstream.json();
        const reply = (data.choices?.[0]?.message?.content || '').trim();
        const costUsd = typeof data.usage?.cost === 'number' ? data.usage.cost : 0;
        recordUsage({ type: 'llm', endpoint: config.llmEndpoint, model: data.model || config.llmModel, inputTokens: data.usage?.prompt_tokens || 0, outputTokens: data.usage?.completion_tokens || 0, estimatedUsd: costUsd, ok: true, latencyMs: Date.now() - start });
        sendJson(res, 200, { reply, model: data.model || config.llmModel, language: lang, rtl: isRtlLanguage(lang), usage: { costUsd } });
        return;
      }

      if (req.method === 'POST' && url.pathname === '/v1/voice/transcribe') {
        assertBudget();
        const body = await readBody(req, config.maxAudioUploadBytes);
        const audioUrl = body.audioUrl || body.audioDataUri;
        if (!audioUrl) {
          sendJson(res, 400, { error: 'audioDataUri or audioUrl required', code: 'BAD_REQUEST' });
          return;
        }
        const headers = requireFalKey();
        const start = Date.now();
        const payload = { audio_url: audioUrl, task: 'transcribe', chunk_level: 'segment', version: '3' };
        if (body.language === 'ar' || body.language === 'dz') payload.language = 'ar';
        else if (body.language === 'fr' || body.language === 'en') payload.language = body.language;
        const upstream = await fetchImpl(`https://fal.run/${config.sttEndpoint}`, { method: 'POST', headers, body: JSON.stringify(payload) });
        if (!upstream.ok) {
          const errText = redactSecrets(await upstream.text(), [config.falKey, config.appToken]);
          recordUsage({ type: 'stt', endpoint: config.sttEndpoint, estimatedUsd: 0, ok: false, latencyMs: Date.now() - start });
          sendJson(res, 502, { error: errText, code: 'FAL_UPSTREAM_ERROR' });
          return;
        }
        const data = await upstream.json();
        const text = (data.text || '').trim();
        const lang = detectLanguage(text);
        recordUsage({ type: 'stt', endpoint: config.sttEndpoint, estimatedUsd: 0, ok: true, latencyMs: Date.now() - start });
        sendJson(res, 200, { text, language: lang, rtl: isRtlLanguage(lang), endpoint: config.sttEndpoint });
        return;
      }

      if (req.method === 'POST' && url.pathname === '/v1/voice/synthesize') {
        assertBudget();
        const body = await readBody(req, 256 * 1024);
        if (!body.text || !body.text.trim()) {
          sendJson(res, 400, { error: 'text required', code: 'BAD_REQUEST' });
          return;
        }
        const headers = requireFalKey();
        const endpoint = body.endpoint || config.ttsEndpoint;
        const start = Date.now();
        const payload = endpoint.includes('chatterbox')
          ? { text: body.text.trim() }
          : { text: body.text.trim(), voice: body.voice || 'Aria', speed: body.speed ?? 1.0, output_format: 'mp3_44100_128' };
        const upstream = await fetchImpl(`https://fal.run/${endpoint}`, { method: 'POST', headers, body: JSON.stringify(payload) });
        if (!upstream.ok) {
          const errText = redactSecrets(await upstream.text(), [config.falKey, config.appToken]);
          recordUsage({ type: 'tts', endpoint, estimatedUsd: 0, ok: false, latencyMs: Date.now() - start });
          sendJson(res, 502, { error: errText, code: 'FAL_UPSTREAM_ERROR' });
          return;
        }
        const data = await upstream.json();
        const audioUrl = data.audio?.url || data.audio_url || '';
        const estUsd = estimateTtsUsd(endpoint, body.text.trim().length);
        recordUsage({ type: 'tts', endpoint, characters: body.text.trim().length, estimatedUsd: estUsd, ok: true, latencyMs: Date.now() - start });
        sendJson(res, 200, { audioUrl, endpoint, characters: body.text.trim().length, estimatedUsd: estUsd });
        return;
      }

      sendJson(res, 404, { error: 'Not found', code: 'NOT_FOUND' });
    } catch (err) {
      const safe = redactSecrets(err.message || 'Internal error', [config.falKey, config.appToken]);
      sendJson(res, err.statusCode || 500, { error: safe, code: err.code || 'INTERNAL_ERROR' });
    }
  });
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const cfg = loadConfig();
  const srv = createOrionServer({ config: cfg });
  srv.listen(cfg.port, cfg.host, () => {
    console.log(`ORION backend listening on http://${cfg.host}:${cfg.port} (FAL_KEY configured: ${Boolean(cfg.falKey)})`);
  });
}
