import test from 'node:test';
import assert from 'node:assert/strict';
import { findAnswer, normalize } from '../lib/search.js';
import { handle, validateContact } from '../lib/handler.js';

test('Vietnamese search handles accents and word boundaries', () => {
  assert.equal(normalize('Đức Toàn'), 'duc toan');
  const entries = [{ keywords: ['dự án'], answer: 'Projects' }];
  assert.equal(findAnswer('Có những dự án nào?', entries)?.answer, 'Projects');
  assert.equal(findAnswer('unrelated', entries), null);
});
test('contact validation trims and checks fields', () => {
  assert.deepEqual(validateContact({ name: ' An ', email: ' a@example.com ', message: ' Hi ' }),
    { name: 'An', email: 'a@example.com', message: 'Hi' });
  assert.equal(validateContact({ name: 'An', email: 'invalid', message: 'Hi' }), null);
});
test('API handles invalid routes, methods and bodies', async () => {
  assert.equal((await handle(new Request('http://localhost/api/unknown'))).status, 404);
  assert.equal((await handle(new Request('http://localhost/api/contact'))).status, 405);
  const r = new Request('http://localhost/api/contact', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' });
  assert.equal((await handle(r)).status, 400);
});
