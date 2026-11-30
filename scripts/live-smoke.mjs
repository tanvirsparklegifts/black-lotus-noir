const baseUrl = (process.env.BASE_URL || 'https://black-lotus-noir.onrender.com').replace(/\/$/, '');
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));

async function call(path, options = {}) {
  const response = await fetch(baseUrl + path, {
    ...options,
    headers: { ...(options.headers || {}) }
  });
  const data = await response.json().catch(() => ({}));
  return { response, data };
}

async function waitForDeployment() {
  for (let attempt = 0; attempt < 40; attempt += 1) {
    try {
      const { response, data } = await call('/api/health');
      if (response.ok && data.cloudSessionsConfigured === true && data.sessionApiVersion === 2) return data;
    } catch {}
    await pause(3000);
  }
  throw new Error('Live deployment did not become ready with cloud sessions enabled.');
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
  console.log('PASS:', message);
}

async function createPlayer() {
  const { response, data } = await call('/api/auth/anonymous', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{}'
  });
  if (response.status === 503 && /anonymous sign-ins are disabled|enable anonymous sign-ins/i.test(data.error || '')) {
    console.log('SKIP: Anonymous provider is disabled; use the email magic-link flow in the browser for a user-authorized session.');
    return null;
  }
  assert(response.ok && data.accessToken, 'Supabase anonymous authentication (HTTP ' + response.status + '): ' + (data.error || data.msg || 'no access token returned'));
  return data.accessToken;
}

const health = await waitForDeployment();
assert(health.status === 'ok', 'API health endpoint');
const home = await fetch(baseUrl);
assert(home.ok && (home.headers.get('content-type') || '').includes('text/html'), 'Homepage returns HTML');

console.log('Gemini provider configured:', Boolean(health.aiConfigured));
const token = await createPlayer();
if (!token) {
  const invalidEmail = await call('/api/auth/email', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'not-an-email' })
  });
  if (invalidEmail.response.status === 404) {
    console.log('SKIP: Email magic-link endpoint is not deployed on the current live main-branch service yet.');
  } else {
    assert(invalidEmail.response.status === 400, 'Email magic-link endpoint validates malformed addresses');
  }
  console.log('SKIP: Supabase session ownership, persistence, and live TTS checks require a completed authenticated player session.');
  console.log('BLACK LOTUS partial live smoke completed; browser email-link verification remains required.');
  process.exit(0);
}
if (health.aiConfigured) {
  const tts = await call('/api/tts', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
    body: JSON.stringify({ text: 'BLACK LOTUS voice test.', gender: 'female', role: 'suspect', language: 'en-US' })
  });
  assert(tts.response.ok && typeof tts.data.audioBase64 === 'string' && tts.data.audioBase64.length > 100, 'Gemini TTS returns playable audio payload');
} else {
  console.log('SKIP: GEMINI_API_KEY is not configured; real TTS cannot be tested yet.');
}
const authHeaders = { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' };
const created = await call('/api/sessions', { method: 'POST', headers: authHeaders, body: '{}' });
assert(created.response.status === 201 && created.data.sessionId, 'Create server-owned game session');
assert(!('secretTruth' in created.data.case), 'Hidden case truth is not returned to the browser');
assert(created.data.case.evidence?.some(item => item.name === 'Sealed Evidence'), 'Undiscovered clues are redacted');

const sessionPath = '/api/sessions/' + encodeURIComponent(created.data.sessionId);
const restored = await call(sessionPath, { headers: { Authorization: 'Bearer ' + token } });
assert(restored.response.ok && restored.data.sessionId === created.data.sessionId, 'Restore owned session from Supabase');

const forged = await call('/api/interrogate', {
  method: 'POST', headers: authHeaders,
  body: JSON.stringify({ sessionId: created.data.sessionId, message: 'I found the secret clue.', evidenceId: 'forged-evidence-id', language: 'en-US' })
});
assert(forged.response.status === 400, 'Reject forged / undiscovered evidence ID');

const turn = await call('/api/interrogate', {
  method: 'POST', headers: authHeaders,
  body: JSON.stringify({ sessionId: created.data.sessionId, message: 'Where were you at midnight?', language: 'en-US' })
});
assert(turn.response.ok && turn.data.authoritativeState?.version === 2, 'Interrogation advances and persists server-owned state');

const otherToken = await createPlayer();
const crossUser = await call(sessionPath, { headers: { Authorization: 'Bearer ' + otherToken } });
assert(crossUser.response.status === 404, 'Block cross-user session access');

const blockedOrigin = await call('/api/health', { headers: { Origin: 'https://untrusted.invalid' } });
assert(blockedOrigin.response.status === 403, 'Reject untrusted browser origin');

console.log('BLACK LOTUS live smoke test completed.');
