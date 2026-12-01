import test from 'node:test';
import assert from 'node:assert/strict';
import { VOICE_LANGUAGES } from './languages.js';

test('NOIR exposes all 132 Gemini 3.8 Flash TTS languages plus auto-detect', () => {
  assert.equal(VOICE_LANGUAGES.length, 133);
  const codes = VOICE_LANGUAGES.map(([, code]) => code);
  assert.equal(new Set(codes).size, 133);
  assert.equal(codes[0], 'auto');
  assert.ok(VOICE_LANGUAGES.some(([name, code]) => name.startsWith('Bangla') && code === 'bn-BD'));
  assert.ok(VOICE_LANGUAGES.some(([name, code]) => name.startsWith('English') && code === 'en-US'));
  assert.ok(VOICE_LANGUAGES.some(([name, code]) => name === 'Vietnamese' && code === 'vi-VN'));
});