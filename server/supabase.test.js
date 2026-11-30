import test from 'node:test';
import assert from 'node:assert/strict';
import { extractBearerToken } from './supabase.js';

test('extracts a standard Bearer access token', () => {
  assert.equal(extractBearerToken('Bearer eyJhbGciOiJIUzI1NiJ9.payload.signature'), 'eyJhbGciOiJIUzI1NiJ9.payload.signature');
});

test('accepts case-insensitive Bearer scheme and surrounding whitespace', () => {
  assert.equal(extractBearerToken('bearer   token-value  '), 'token-value');
});

test('rejects missing or malformed authorization headers', () => {
  assert.equal(extractBearerToken(undefined), '');
  assert.equal(extractBearerToken(''), '');
  assert.equal(extractBearerToken('Basic dXNlcjpwYXNz'), 'Basic dXNlcjpwYXNz');
});
