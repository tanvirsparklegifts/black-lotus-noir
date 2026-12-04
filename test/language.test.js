import test from 'node:test';
import assert from 'node:assert/strict';
import { containsBangla, detectLanguage, resolveLanguage, resolveSpeechLocale } from '../server/language.js';

test('detects Bengali-script Bangla with or without punctuation', () => {
  assert.equal(detectLanguage('আপনি কোথায় ছিলেন?'), 'bn');
  assert.equal(detectLanguage('আপনি কোথায় ছিলেন'), 'bn');
  assert.equal(detectLanguage('বাংলা ভাষা'), 'bn');
  assert.equal(containsBangla('বাংলা'), true);
});

test('detects ordinary English, including W and question marks', () => {
  assert.equal(detectLanguage('Where were you last night?'), 'en');
  assert.equal(detectLanguage('What would you like?'), 'en');
  assert.equal(containsBangla('Where were you?'), false);
});

test('uses the dominant script in mixed Bangla-English messages', () => {
  assert.equal(detectLanguage('Please বলুন what happened'), 'en');
  assert.equal(detectLanguage('আপনি please বলুন'), 'bn');
});

test('detects common Banglish transliteration', () => {
  assert.equal(detectLanguage('Ami tomake kichu bolte chai'), 'bn');
  assert.equal(detectLanguage('Jante chai koi cila'), 'bn');
});

test('respects an explicitly selected locale', () => {
  assert.equal(resolveLanguage('আপনি কোথায়?', 'en-US'), 'en-US');
  assert.equal(resolveSpeechLocale('Hello', 'bn-BD'), 'bn-BD');
});

test('automatically resolves response and speech locales from transcript text', () => {
  assert.equal(resolveLanguage('আপনি কোথায়?', 'auto'), 'bn');
  assert.equal(resolveSpeechLocale('আপনি কোথায়?', 'auto'), 'bn-BD');
  assert.equal(resolveSpeechLocale('Where were you?', 'auto'), 'en-US');
});
