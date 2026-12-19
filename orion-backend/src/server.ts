import http from 'node:http';
import crypto from 'node:crypto';
import { loadConfig, redactSecrets } from './config/env.js';
import { FalClient, VERIFIED_FAL_MODELS } from './services/falClient.js';
import { buildSystemPrompt, sanitizeMessages } from './services/conversationEngine.js';
import { detectLanguage, isRtlLanguage } from './services/languageService.js';
import { UsageTracker, estimateTtsUsd } from './services/usageTracker.js';
import type { ChatRequest, CompanionConfig, SynthesizeRequest, TranscribeRequest } from './types/index.js';

const config = loadConfig();
const fal = new FalClient(config);
const usage = new UsageTracker({
  filePath: config.usageFilePath,
  dailyMaxRequests: config.dailyMaxRequests,
  dailyMaxUsd: config.dailyMaxUsd,
});

function setSecurityHeaders(res: http.ServerResponse, origin?: string): void {
  const allowOrigin =
    config.allowedOrigins.includes('*')
      ? '*'
      : origin && config.allowedOrigins.includes(origin)
        ? origin
        : config.allowedOrigins[0] || '';
  if (allowOrigin) res.setHeader('Access-Control-Allow-Origin', allowOrigin);
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
}

function sendJson(res: http.ServerResponse, status: number, body: unknown): void {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(body));
}

function checkAuth(req: http.IncomingMessage): boolean {
  if (!config.appToken) return true;
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  if (!token || token.length !== config.appToken.length) return false;
  return crypto.timingSafeEqual(Buffer.from(token), Buffer.from(config.appToken));
}

async function readJsonBody<T>(req: http.IncomingMessage, maxBytes: number): Promise<T> {
  const chunks: Buffer[] = [];
  let total = 0;
  for await (const chunk of req) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    total += buf.length;
    if (total > maxBytes) {
      const err = new Error('Payload too large') as Error & { statusCode?: number };
      err.statusCode = 413;
      throw err;
    }
    chunks.push(buf);
  }
  const text = Buffer.concat(chunks).toString('utf8');
  return JSON.parse(text || '{}') as T;
}

const server = http.createServer(async (req, res) => {
  setSecurityHeaders(res, req.headers.origin);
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
      falKeyConfigured: fal.isConfigured(),
      llmModel: config.llmModel,
      sttEndpoint: config.sttEndpoint,
      ttsEndpoint: config.ttsEndpoint,
      timestamp: new Date().toISOString(),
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
      sendJson(res, 200, usage.getSummary(fal.isConfigured()));
      return;
    }

    if (req.method === 'POST' && url.pathname === '/v1/chat') {
      usage.assertWithinBudget();
      const body = await readJsonBody<ChatRequest>(req, 1024 * 1024);
      const history = sanitizeMessages(body.messages || []);
      if (history.length === 0) {
        sendJson(res, 400, { error: 'messages must contain at least one non-empty user message', code: 'BAD_REQUEST' });
        return;
      }

      const lastUser = [...history].reverse().find((m) => m.role === 'user')?.content || '';
      const detectedLang = detectLanguage(lastUser);
      const companion: CompanionConfig = {
        aiName: body.companion?.aiName || 'ORION',
        language: body.companion?.language || 'auto',
        personality: body.companion?.personality || 'balanced',
        responseLength: body.companion?.responseLength || 'concise',
        voice: body.companion?.voice,
        llmModel: body.companion?.llmModel || config.llmModel,
        ttsEndpoint: body.companion?.ttsEndpoint || config.ttsEndpoint,
      };
      const effectiveLang = companion.language === 'auto' ? detectedLang : companion.language;
      const messages = [{ role: 'system' as const, content: buildSystemPrompt({ ...companion, language: effectiveLang }) }, ...history];

      const start = Date.now();
      const result = await fal.chatCompletion({ messages, model: companion.llmModel });
      usage.record({
        type: 'llm',
        endpoint: config.llmEndpoint,
        model: result.model,
        inputTokens: result.inputTokens,
        outputTokens: result.outputTokens,
        estimatedUsd: result.costUsd,
        ok: true,
        latencyMs: Date.now() - start,
      });

      sendJson(res, 200, {
        reply: result.text,
        model: result.model,
        language: effectiveLang,
        rtl: isRtlLanguage(effectiveLang),
        usage: { inputTokens: result.inputTokens, outputTokens: result.outputTokens, costUsd: result.costUsd },
      });
      return;
    }

    if (req.method === 'POST' && url.pathname === '/v1/chat/stream') {
      usage.assertWithinBudget();
      const body = await readJsonBody<ChatRequest>(req, 1024 * 1024);
      const history = sanitizeMessages(body.messages || []);
      if (history.length === 0) {
        sendJson(res, 400, { error: 'messages required', code: 'BAD_REQUEST' });
        return;
      }

      const lastUser = [...history].reverse().find((m) => m.role === 'user')?.content || '';
      const detectedLang = detectLanguage(lastUser);
      const companion: CompanionConfig = {
        aiName: body.companion?.aiName || 'ORION',
        language: body.companion?.language || 'auto',
        personality: body.companion?.personality || 'balanced',
        responseLength: body.companion?.responseLength || 'concise',
        llmModel: body.companion?.llmModel || config.llmModel,
      };
      const effectiveLang = companion.language === 'auto' ? detectedLang : companion.language;
      const messages = [{ role: 'system' as const, content: buildSystemPrompt({ ...companion, language: effectiveLang }) }, ...history];

      res.statusCode = 200;
      res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
      res.setHeader('Cache-Control', 'no-cache, no-transform');
      res.setHeader('Connection', 'keep-alive');

      const controller = new AbortController();
      req.on('close', () => controller.abort());

      const start = Date.now();
      const { fullText, model } = await fal.chatCompletionStream({
        messages,
        model: companion.llmModel,
        signal: controller.signal,
        onDelta: (delta) => {
          res.write(`data: ${JSON.stringify({ delta, language: effectiveLang, rtl: isRtlLanguage(effectiveLang) })}\n\n`);
        },
      });
      usage.record({ type: 'llm', endpoint: config.llmEndpoint, model, estimatedUsd: 0, ok: true, latencyMs: Date.now() - start });
      res.write(`data: ${JSON.stringify({ done: true, reply: fullText, model, language: effectiveLang, rtl: isRtlLanguage(effectiveLang) })}\n\n`);
      res.end();
      return;
    }

    if (req.method === 'POST' && url.pathname === '/v1/voice/transcribe') {
      usage.assertWithinBudget();
      const body = await readJsonBody<TranscribeRequest>(req, config.maxAudioUploadBytes);
      const audioSource = body.audioUrl || body.audioDataUri;
      if (!audioSource) {
        sendJson(res, 400, { error: 'audioDataUri or audioUrl is required', code: 'BAD_REQUEST' });
        return;
      }

      const start = Date.now();
      const result = await fal.transcribeAudio({ audioUrl: audioSource, language: body.language });
      usage.record({ type: 'stt', endpoint: result.endpoint, estimatedUsd: 0, ok: true, latencyMs: Date.now() - start });

      const detected = detectLanguage(result.text);
      sendJson(res, 200, {
        text: result.text,
        language: detected,
        rtl: isRtlLanguage(detected),
        endpoint: result.endpoint,
      });
      return;
    }

    if (req.method === 'POST' && url.pathname === '/v1/voice/synthesize') {
      usage.assertWithinBudget();
      const body = await readJsonBody<SynthesizeRequest>(req, 256 * 1024);
      if (!body.text || !body.text.trim()) {
        sendJson(res, 400, { error: 'text is required', code: 'BAD_REQUEST' });
        return;
      }

      const start = Date.now();
      const result = await fal.synthesizeSpeech({
        text: body.text,
        language: body.language,
        voice: body.voice,
        endpoint: body.endpoint,
        speed: body.speed,
      });
      const estimatedUsd = estimateTtsUsd(result.endpoint, result.characters);
      usage.record({
        type: 'tts',
        endpoint: result.endpoint,
        characters: result.characters,
        estimatedUsd,
        ok: true,
        latencyMs: Date.now() - start,
      });

      sendJson(res, 200, {
        audioUrl: result.audioUrl,
        endpoint: result.endpoint,
        characters: result.characters,
        estimatedUsd,
      });
      return;
    }

    sendJson(res, 404, { error: 'Not found', code: 'NOT_FOUND' });
  } catch (error) {
    const err = error as Error & { statusCode?: number; code?: string };
    const status = err.statusCode || 500;
    const safeMsg = redactSecrets(err.message || 'Internal server error', [config.falKey, config.appToken]);
    if (!res.headersSent) {
      sendJson(res, status, { error: safeMsg, code: err.code || 'INTERNAL_ERROR' });
    } else {
      res.write(`data: ${JSON.stringify({ error: safeMsg, code: err.code || 'STREAM_ERROR' })}\n\n`);
      res.end();
    }
  }
});

server.listen(config.port, config.host, () => {
  console.log(`ORION backend listening on http://${config.host}:${config.port} (FAL_KEY configured: ${fal.isConfigured()})`);
});
