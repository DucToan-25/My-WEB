import test from 'node:test';
import assert from 'node:assert/strict';
import { modelAnswer, notifyContact } from '../lib/integrations.js';

test('Gemini response is extracted from generateContent', async t => {
  process.env.GEMINI_API_KEY = 'test-only';
  t.mock.method(globalThis, 'fetch', async () => Response.json({ candidates: [
    { content: { parts: [{ text: 'Xin chào' }] } }
  ] }));
  assert.equal(await modelAnswer('Xin chào', { projects: [] }), 'Xin chào');
});
test('notification can be skipped when configuration is absent', async t => {
  delete process.env.RESEND_API_KEY;
  const fetch = t.mock.method(globalThis, 'fetch', async () => { throw new Error('Unexpected call'); });
  await notifyContact({ name: 'Test', email: 'test@example.com', message: 'Test' });
  assert.equal(fetch.mock.callCount(), 0);
});
