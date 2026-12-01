import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';

let child;
let baseUrl;

async function freePort() {
  const server = createServer();
  await new Promise((resolve, reject) => server.listen(0, '127.0.0.1', resolve).once('error', reject));
  const port = server.address().port;
  await new Promise(resolve => server.close(resolve));
  return port;
}

before(async () => {
  const port = await freePort();
  baseUrl = `http://127.0.0.1:${port}`;
  child = spawn(process.execPath, ['server/index.js'], {
    cwd: process.cwd(),
    env: {
      ...process.env,
      PORT: String(port),
      NODE_ENV: 'test',
      CLIENT_ORIGIN: 'https://allowed.example',
      GEMINI_API_KEY: ''
    },
    stdio: 'ignore'
  });

  const deadline = Date.now() + 8000;
  while (Date.now() < deadline) {
    if (child.exitCode !== null) throw new Error(`API server exited with code ${child.exitCode}`);
    try {
      const response = await fetch(`${baseUrl}/api/health`);
      if (response.ok) return;
    } catch {}
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  throw new Error('API server did not become ready within 8 seconds.');
});

after(() => {
  if (child && child.exitCode === null) child.kill('SIGTERM');
});

test('email auth validates addresses and rate-limits magic-link requests', async () => {
  let response;
  for (let attempt = 0; attempt < 5; attempt += 1) {
    response = await fetch(`${baseUrl}/api/auth/email`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'not-an-email' })
    });
    assert.equal(response.status, 400);
  }
  response = await fetch(`${baseUrl}/api/auth/email`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'not-an-email' })
  });
  assert.equal(response.status, 429);
});

test('health endpoint reports scripted mode without a provider key', async () => {
  const response = await fetch(`${baseUrl}/api/health`);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), {
    status: 'ok',
    service: 'black-lotus-noir-api',
    aiConfigured: false,
    cloudSessionsConfigured: false,
    sessionApiVersion: 2
  });
});

test('fallback case generation rotates between the two offline cases', async () => {
  const first = await fetch(`${baseUrl}/api/cases/generate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({})
  });
  assert.equal(first.status, 200);
  const firstData = await first.json();
  assert.equal(firstData.mode, 'demo-fallback');
  assert.ok(firstData.case.id);

  const second = await fetch(`${baseUrl}/api/cases/generate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ excludeCaseId: firstData.case.id })
  });
  assert.equal(second.status, 200);
  const secondData = await second.json();
  assert.notEqual(secondData.case.id, firstData.case.id);
});

test('interrogation rejects an empty detective history', async () => {
  const response = await fetch(`${baseUrl}/api/interrogate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ history: [] })
  });
  assert.equal(response.status, 400);
  assert.match((await response.json()).error, /detective message/i);
});

test('offline mode refuses to silently answer in English for other selected languages', async () => {
  const response = await fetch(`${baseUrl}/api/interrogate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      caseData: { title: 'Test Case', suspectName: 'Test Suspect', evidence: [] },
      state: {},
      language: 'fr-FR',
      languageName: 'French (France)',
      history: [{ speaker: 'detective', text: 'Où étiez-vous hier soir ?' }]
    })
  });
  assert.equal(response.status, 503);
  assert.match((await response.json()).error, /English and Bangla only/i);
});

test('scripted interrogation responds with bounded structured output', async () => {
  const response = await fetch(`${baseUrl}/api/interrogate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      caseData: {
        title: 'Test Case',
        suspectName: 'Test Suspect',
        evidence: [
          { id: 'e1', name: 'Ledger', description: 'A ledger' },
          { id: 'e2', name: 'Key', description: 'A key' },
          { id: 'e3', name: 'Letter', description: 'A letter' }
        ]
      },
      state: { discoveredEvidenceIds: ['e1', 'e2'], presentedEvidenceIds: [] },
      history: [{ speaker: 'detective', text: 'Where were you?' }]
    })
  });
  assert.equal(response.status, 200);
  const data = await response.json();
  assert.equal(data.mode, 'scripted-fallback');
  assert.equal(typeof data.response.dialogue, 'string');
  assert.ok(data.response.dialogue.length > 0);
  assert.ok(data.response.suggestedChoices.length <= 3);
});

test('forwarded client IP headers are accepted behind the Render proxy', async () => {
  const response = await fetch(`${baseUrl}/api/health`, {
    headers: { 'X-Forwarded-For': '203.0.113.10' }
  });
  assert.equal(response.status, 200);
  assert.equal((await response.json()).status, 'ok');
});

test('same-origin browser requests work even when their origin is not separately allowlisted', async () => {
  const response = await fetch(`${baseUrl}/api/health`, {
    headers: { Origin: baseUrl }
  });
  assert.equal(response.status, 200);
  assert.equal((await response.json()).status, 'ok');
});

test('offline case can unlock the final exhibit and then reach a confession', async () => {
  const caseData = {
    title: 'A Test in the Rain',
    suspectName: 'Morgan Vale',
    evidence: [
      { id: 'ex-1', name: 'Harbor Ledger', description: 'A cargo ledger.' },
      { id: 'ex-2', name: 'Brass Key', description: 'A key from the dock office.' },
      { id: 'ex-3', name: 'Sealed Letter', description: 'A letter linking the suspect to the shipment.' }
    ]
  };
  const unlockResponse = await fetch(`${baseUrl}/api/interrogate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      caseData,
      state: {
        discoveredEvidenceIds: ['ex-1', 'ex-2'],
        presentedEvidenceIds: ['ex-1']
      },
      history: [{ speaker: 'detective', text: 'Explain the ledger.' }]
    })
  });
  assert.equal(unlockResponse.status, 200);
  const unlockData = await unlockResponse.json();
  assert.equal(unlockData.newlyUnlockedEvidence.id, 'ex-3');
  assert.equal(unlockData.response.isConfessed, false);

  const confessionResponse = await fetch(`${baseUrl}/api/interrogate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      caseData,
      state: {
        discoveredEvidenceIds: ['ex-1', 'ex-2', 'ex-3'],
        presentedEvidenceIds: ['ex-1']
      },
      history: [{ speaker: 'detective', text: 'Now tell me the truth and confess.' }]
    })
  });
  assert.equal(confessionResponse.status, 200);
  const confessionData = await confessionResponse.json();
  assert.equal(confessionData.response.isConfessed, true);
});

test('unapproved browser origins receive a safe 403 JSON response', async () => {
  const response = await fetch(`${baseUrl}/api/health`, {
    headers: { Origin: 'https://untrusted.example' }
  });
  assert.equal(response.status, 403);
  assert.deepEqual(await response.json(), { error: 'Origin is not allowed.' });
  assert.equal(response.headers.get('access-control-allow-origin'), null);
});

test('malformed JSON receives a safe 400 JSON response', async () => {
  const response = await fetch(`${baseUrl}/api/interrogate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{not-json'
  });
  assert.equal(response.status, 400);
  assert.deepEqual(await response.json(), { error: 'Invalid JSON request body.' });
});


test('Bengali confession phrases are recognized after the evidence threshold is met', async () => {
  const caseData = {
    title: 'A Test in Bangla',
    suspectName: 'Morgan Vale',
    evidence: [
      { id: 'bn-1', name: 'Harbor Ledger', description: 'A cargo ledger.' },
      { id: 'bn-2', name: 'Brass Key', description: 'A key from the dock office.' },
      { id: 'bn-3', name: 'Sealed Letter', description: 'A letter linking the suspect to the shipment.' }
    ]
  };
  const response = await fetch(`${baseUrl}/api/interrogate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      caseData,
      state: {
        discoveredEvidenceIds: ['bn-1', 'bn-2', 'bn-3'],
        presentedEvidenceIds: ['bn-1', 'bn-2', 'bn-3']
      },
      language: 'bn-BD',
      history: [{ speaker: 'detective', text: 'সব খুলে বলুন।' }]
    })
  });
  assert.equal(response.status, 200);
  const data = await response.json();
  assert.equal(data.response.isConfessed, true);
});


test('TTS endpoint validates empty text before checking provider configuration', async () => {
  const response = await fetch(`${baseUrl}/api/tts`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text: '   ' })
  });
  assert.equal(response.status, 400);
  assert.match((await response.json()).error, /text is required/i);
});

test('TTS endpoint reports the expected no-key fallback state', async () => {
  const response = await fetch(`${baseUrl}/api/tts`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text: 'A test line', gender: 'male', role: 'suspect', language: 'en-US' })
  });
  assert.equal(response.status, 503);
  assert.match((await response.json()).error, /GEMINI_API_KEY/i);
});

test('TTS endpoint enforces a dedicated per-client request limit', async () => {
  const responses = [];
  for (let index = 0; index < 7; index += 1) {
    responses.push(await fetch(`${baseUrl}/api/tts`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: `Rate-limit probe ${index}` })
    }));
  }
  assert.equal(responses.at(-1).status, 429);
  assert.match((await responses.at(-1).json()).error, /too many voice requests/i);
});


test('production rejects client-authoritative gameplay when Supabase is not configured', async () => {
  const port = await freePort();
  const url = `http://127.0.0.1:${port}`;
  const productionServer = spawn(process.execPath, ['server/index.js'], {
    cwd: process.cwd(),
    env: {
      ...process.env,
      PORT: String(port),
      NODE_ENV: 'production',
      CLIENT_ORIGIN: 'https://allowed.example',
      SUPABASE_URL: '',
      SUPABASE_PUBLISHABLE_KEY: '',
      NOIR_SESSION_API_SECRET: '',
      GEMINI_API_KEY: ''
    },
    stdio: 'ignore'
  });

  try {
    const deadline = Date.now() + 8000;
    let ready = false;
    while (Date.now() < deadline) {
      if (productionServer.exitCode !== null) throw new Error(`Production API exited with code ${productionServer.exitCode}`);
      try {
        const response = await fetch(`${url}/api/health`);
        if (response.ok) { ready = true; break; }
      } catch {}
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    assert.equal(ready, true, 'production API becomes ready');
    const response = await fetch(`${url}/api/interrogate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ caseData: { secretTruth: 'forged' }, history: [{ speaker: 'detective', text: 'Tell me the truth.' }] })
    });
    assert.equal(response.status, 503);
    assert.match((await response.json()).error, /secure cloud sessions are required/i);
  } finally {
    if (productionServer.exitCode === null) productionServer.kill('SIGTERM');
  }
});
