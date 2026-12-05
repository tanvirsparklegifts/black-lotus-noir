const baseUrl = (process.env.BASE_URL || 'https://black-lotus-noir.onrender.com').replace(/\/$/, '');
const tokenA = process.env.NOIR_QA_ACCESS_TOKEN_A;
const tokenB = process.env.NOIR_QA_ACCESS_TOKEN_B;

function assert(condition, message) {
  if (!condition) throw new Error(message);
  console.log('PASS:', message);
}

async function request(path, { token, method = 'GET', body } = {}) {
  const response = await fetch(baseUrl + path, {
    method,
    headers: {
      ...(token ? { Authorization: 'Bearer ' + token } : {}),
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {})
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {})
  });
  const data = await response.json().catch(() => ({}));
  return { response, data };
}

async function main() {
  if (!tokenA || !tokenB) {
    console.log('SKIP: Set NOIR_QA_ACCESS_TOKEN_A and NOIR_QA_ACCESS_TOKEN_B as protected CI secrets.');
    process.exit(0);
  }

  const health = await request('/api/health');
  assert(health.response.ok && health.data.status === 'ok' && health.data.cloudSessionsConfigured, 'Live API and cloud sessions are healthy');

  const unauthenticated = await request('/api/sessions', { method: 'POST', body: {} });
  assert([401, 403].includes(unauthenticated.response.status), 'Unauthenticated session creation is rejected');

  const created = await request('/api/sessions', { token: tokenA, method: 'POST', body: {} });
  assert(created.response.status === 201 && created.data.sessionId, 'Authenticated player can create a server-owned session');
  assert(!Object.hasOwn(created.data.case || {}, 'secretTruth'), 'Hidden case truth is not exposed');
  assert((created.data.case?.evidence || []).some(item => item.name === 'Sealed Evidence'), 'Undiscovered evidence is redacted');

  const sessionPath = '/api/sessions/' + encodeURIComponent(created.data.sessionId);
  const forged = await request('/api/interrogate', {
    token: tokenA, method: 'POST',
    body: { sessionId: created.data.sessionId, message: 'Explain this evidence.', evidenceId: 'qa-forged-evidence-id', language: 'en-US' }
  });
  assert(forged.response.status === 400, 'Forged or undiscovered evidence is rejected');

  const turn = await request('/api/interrogate', {
    token: tokenA, method: 'POST',
    body: { sessionId: created.data.sessionId, message: 'Where were you at midnight?', language: 'en-US' }
  });
  assert(turn.response.ok && turn.data.authoritativeState?.version === 2, 'Interrogation advances server-owned state');

  const restored = await request(sessionPath, { token: tokenA });
  assert(restored.response.ok && restored.data.sessionId === created.data.sessionId, 'Player can restore their own session');
  assert(restored.data.state?.version === 2, 'Persisted progression survives session reload');

  const crossUser = await request(sessionPath, { token: tokenB });
  assert(crossUser.response.status === 404, 'A different authenticated user cannot read this session');

  for (const gender of ['female', 'male']) {
    const tts = await request('/api/tts', {
      token: tokenA, method: 'POST',
      body: { text: 'আমি সত্যিটা বলতে চাই, গোয়েন্দা।', language: 'bn-BD', languageName: 'Bangla (Bangladesh)', gender, role: 'suspect' }
    });
    assert(tts.response.ok && tts.data.mimeType === 'audio/wav' && typeof tts.data.audioBase64 === 'string', 'Bangla ' + gender + ' TTS returns WAV audio');
    const wav = Buffer.from(tts.data.audioBase64, 'base64');
    assert(wav.length > 44 && wav.toString('ascii', 0, 4) === 'RIFF' && wav.toString('ascii', 8, 12) === 'WAVE', 'Bangla ' + gender + ' TTS payload has a valid WAV container');
  }

  console.log('Authenticated BLACK LOTUS live API checks completed. Note: this verifies audio generation/container only, not Android device playback.');
}

main().catch(error => {
  console.error('FAIL:', error.message);
  process.exitCode = 1;
});
