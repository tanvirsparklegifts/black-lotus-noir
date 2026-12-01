import test from 'node:test';
import assert from 'node:assert/strict';
import { audioToWavBase64, extractAudioData } from './tts.js';

test('Gemini unary WAV payload is preserved without a duplicate RIFF header', () => {
  const wav = Buffer.alloc(48);
  wav.write('RIFF', 0);
  wav.write('WAVE', 8);
  const base64 = wav.toString('base64');
  assert.equal(audioToWavBase64(base64), base64);
});

test('headerless PCM payload is wrapped in a valid mono WAV container', () => {
  const pcm = Buffer.from([0, 0, 1, 0]);
  const wav = Buffer.from(audioToWavBase64(pcm.toString('base64'), 24000), 'base64');
  assert.equal(wav.toString('ascii', 0, 4), 'RIFF');
  assert.equal(wav.toString('ascii', 8, 12), 'WAVE');
  assert.equal(wav.readUInt32LE(40), pcm.length);
});

test('Gemini Interactions REST audio is extracted from the final audio step', () => {
  const result = {
    steps: [
      { type: 'model_output', content: [{ type: 'text', text: 'ignored' }] },
      { type: 'model_output', content: [{ type: 'audio', data: 'first' }] },
      { type: 'model_output', content: [{ type: 'audio', data: 'final' }] }
    ]
  };
  assert.equal(extractAudioData(result), 'final');
});

test('missing Gemini audio returns null instead of an invalid WAV', () => {
  assert.equal(extractAudioData({ steps: [] }), null);
});