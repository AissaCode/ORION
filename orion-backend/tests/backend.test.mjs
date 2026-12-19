import test from 'node:test';
import assert from 'node:assert/strict';
import os from 'node:os';
import path from 'node:path';
import fs from 'node:fs';
import { createOrionServer, detectLanguage, isRtlLanguage, redactSecrets, estimateTtsUsd } from '../runtime/server.mjs';

function makeTempUsagePath() {
  return path.join(os.tmpdir(), `orion-test-usage-${Date.now()}-${Math.random().toString(16).slice(2)}.json`);
}

test('language detection handles Arabic, Algerian Darija, French, and English', () => {
  assert.equal(detectLanguage('السلام عليكم، كيف حالك اليوم؟'), 'ar');
  assert.equal(isRtlLanguage('ar'), true);
  assert.equal(detectLanguage('واش راك خويا، راني مليح بزاف اليوم'), 'dz');
  assert.equal(isRtlLanguage('dz'), true);
  assert.equal(detectLanguage('wesh rak labas bzzaf lyoum'), 'dz');
  assert.equal(detectLanguage('Bonjour, comment puis-je améliorer mon projet ?'), 'fr');
  assert.equal(isRtlLanguage('fr'), false);
  assert.equal(detectLanguage('Tell me about the architecture of Orion.'), 'en');
  assert.equal(isRtlLanguage('en'), false);
});

test('secret redaction strips FAL_KEY and bearer credentials', () => {
  const sample = 'Error with Key abcdefghijklmno:123456 and Bearer zyxwvutsrqponmlk and fal_secret123456789';
  const cleaned = redactSecrets(sample, ['abcdefghijklmno:123456']);
  assert.equal(cleaned.includes('abcdefghijklmno:123456'), false);
  assert.equal(cleaned.includes('zyxwvutsrqponmlk'), false);
  assert.equal(cleaned.includes('fal_secret123456789'), false);
});

test('TTS cost estimator matches verified fal.ai pricing', () => {
  assert.equal(estimateTtsUsd('fal-ai/elevenlabs/tts/turbo-v2.5', 1000), 0.05);
  assert.equal(estimateTtsUsd('fal-ai/elevenlabs/tts/eleven-v3', 1000), 0.1);
  assert.equal(estimateTtsUsd('fal-ai/chatterbox/text-to-speech/multilingual', 1000), 0.025);
});

test('backend HTTP routes: health, auth guard, missing FAL_KEY, mocked chat/STT/TTS, and budget enforcement', async () => {
  const usageFilePath = makeTempUsagePath();
  const capturedCalls = [];
  const fakeFetch = async (url, init) => {
    capturedCalls.push({ url, auth: init?.headers?.Authorization, body: JSON.parse(init?.body || '{}') });
    if (url.includes('chat/completions')) {
      return new Response(JSON.stringify({
        model: 'google/gemini-2.5-flash',
        choices: [{ message: { content: 'راني هنا باش نعاونك!' } }],
        usage: { prompt_tokens: 42, completion_tokens: 18, cost: 0.0005 },
      }), { status: 200, headers: { 'Content-Type': 'application/json' } });
    }
    if (url.includes('wizper')) {
      return new Response(JSON.stringify({ text: 'واش راك خويا' }), { status: 200 });
    }
    if (url.includes('elevenlabs')) {
      return new Response(JSON.stringify({ audio: { url: 'https://v3.fal.media/mock-audio.mp3' } }), { status: 200 });
    }
    return new Response('unexpected', { status: 404 });
  };

  // 1) Server with FAL_KEY missing returns 503 safely
  const noKeyServer = createOrionServer({
    config: {
      port: 0, host: '127.0.0.1', falKey: '', appToken: '', allowedOrigins: ['*'],
      llmEndpoint: 'openrouter/router/openai/v1/chat/completions', llmModel: 'google/gemini-2.5-flash',
      sttEndpoint: 'fal-ai/wizper', ttsEndpoint: 'fal-ai/elevenlabs/tts/turbo-v2.5',
      dailyMaxRequests: 10, dailyMaxUsd: 1, maxAudioUploadBytes: 1048576, usageFilePath: makeTempUsagePath(),
    },
    fetchImpl: fakeFetch,
  });
  await new Promise((r) => noKeyServer.listen(0, '127.0.0.1', r));
  const noKeyPort = noKeyServer.address().port;
  const h1 = await fetch(`http://127.0.0.1:${noKeyPort}/health`).then((r) => r.json());
  assert.equal(h1.status, 'ok');
  assert.equal(h1.falKeyConfigured, false);
  const c1 = await fetch(`http://127.0.0.1:${noKeyPort}/v1/chat`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ messages: [{ role: 'user', content: 'hi' }] }),
  });
  assert.equal(c1.status, 503);
  noKeyServer.close();

  // 2) Full flow with mock fetch & budget limit = 3 requests
  const srv = createOrionServer({
    config: {
      port: 0, host: '127.0.0.1', falKey: 'test_fal_key_99999999', appToken: 'app_secret_token_1234', allowedOrigins: ['*'],
      llmEndpoint: 'openrouter/router/openai/v1/chat/completions', llmModel: 'google/gemini-2.5-flash',
      sttEndpoint: 'fal-ai/wizper', ttsEndpoint: 'fal-ai/elevenlabs/tts/turbo-v2.5',
      dailyMaxRequests: 3, dailyMaxUsd: 1, maxAudioUploadBytes: 1048576, usageFilePath,
    },
    fetchImpl: fakeFetch,
  });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const port = srv.address().port;
  const auth = { 'Content-Type': 'application/json', Authorization: 'Bearer app_secret_token_1234' };

  // Unauthorized rejected
  const unauth = await fetch(`http://127.0.0.1:${port}/v1/models`);
  assert.equal(unauth.status, 401);

  // Chat (Darija)
  const chatRes = await fetch(`http://127.0.0.1:${port}/v1/chat`, {
    method: 'POST', headers: auth,
    body: JSON.stringify({ messages: [{ role: 'user', content: 'واش راك خويا؟' }] }),
  }).then((r) => r.json());
  assert.equal(chatRes.language, 'dz');
  assert.equal(chatRes.rtl, true);
  assert.equal(chatRes.reply, 'راني هنا باش نعاونك!');

  // STT
  const sttRes = await fetch(`http://127.0.0.1:${port}/v1/voice/transcribe`, {
    method: 'POST', headers: auth,
    body: JSON.stringify({ audioDataUri: 'data:audio/m4a;base64,AAAA', language: 'dz' }),
  }).then((r) => r.json());
  assert.equal(sttRes.text, 'واش راك خويا');
  assert.equal(sttRes.rtl, true);
  assert.equal(capturedCalls[1].body.language, 'ar'); // Mapped correctly for Wizper

  // TTS
  const ttsRes = await fetch(`http://127.0.0.1:${port}/v1/voice/synthesize`, {
    method: 'POST', headers: auth,
    body: JSON.stringify({ text: 'مرحبا بك في أوريون', language: 'ar' }),
  }).then((r) => r.json());
  assert.equal(ttsRes.audioUrl, 'https://v3.fal.media/mock-audio.mp3');
  assert.ok(ttsRes.estimatedUsd > 0);

  // Budget limit enforcement (4th request blocked with 429)
  const over = await fetch(`http://127.0.0.1:${port}/v1/chat`, {
    method: 'POST', headers: auth,
    body: JSON.stringify({ messages: [{ role: 'user', content: 'another' }] }),
  });
  assert.equal(over.status, 429);

  // Verify Key header sent ONLY upstream, never exposed in response
  assert.equal(capturedCalls[0].auth, 'Key test_fal_key_99999999');
  assert.equal(JSON.stringify(chatRes).includes('test_fal_key_99999999'), false);

  srv.close();
  if (fs.existsSync(usageFilePath)) fs.unlinkSync(usageFilePath);
});
