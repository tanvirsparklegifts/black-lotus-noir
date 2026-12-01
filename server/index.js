import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { normalizeEvidence, normalizeEvidenceIds, normalizeGeneratedEvidence, resolveClueDisclosure, canConfess, selectFallbackCase } from './game-engine.js';
import { audioToWavBase64, extractAudioData } from './tts.js';
import { containsBangla, resolveLanguage, resolveSpeechLocale } from './language.js';
import { supabaseConfigured, extractBearerToken, createAnonymousSession, sendEmailOtp, signOutUser, verifyAccessToken, insertGameSession, getOwnedGameSession, updateOwnedGameSession, refreshAnonymousSession } from './supabase.js';

const app = express();
// Render terminates TLS and forwards the original client IP in X-Forwarded-For.
// Trust the single Render proxy hop so express-rate-limit can identify clients safely.
app.set('trust proxy', 1);
const PORT = Number(process.env.PORT || 8787);
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const TEXT_MODEL = process.env.GEMINI_TEXT_MODEL || 'gemini-3.8-flash';
const TTS_MODEL = process.env.GEMINI_TTS_MODEL || 'gemini-3.8-flash-tts';
const ALLOWED_ORIGIN = process.env.CLIENT_ORIGIN;

app.use(helmet());
const allowedOrigins = ALLOWED_ORIGIN ? ALLOWED_ORIGIN.split(',').map(v => v.trim()).filter(Boolean) : [];
// Same-origin browser requests do not need CORS headers. Skip the CORS
// middleware for them, while retaining the explicit allowlist for cross-origin calls.
const corsMiddleware = cors({
  origin(origin, callback) {
    if (!origin) return callback(null, true);
    if (allowedOrigins.includes(origin)) return callback(null, true);
    const localDevOrigin = /^http:\/\/localhost:(5173|4173)$/.test(origin);
    if (!ALLOWED_ORIGIN && process.env.NODE_ENV !== 'production' && localDevOrigin) return callback(null, true);
    return callback(new Error('Origin is not allowed by this API.'));
  }
});
app.use((req, res, next) => {
  const origin = req.get('origin');
  if (!origin) return next();
  try {
    const parsedOrigin = new URL(origin);
    const requestHost = req.get('host');
    const forwardedProto = req.get('x-forwarded-proto')?.split(',')[0]?.trim();
    const requestProto = forwardedProto || req.protocol;
    if (parsedOrigin.host === requestHost && parsedOrigin.protocol === `${requestProto}:`) {
      return next();
    }
  } catch {
    // Invalid Origin values are rejected by the CORS allowlist middleware.
  }
  return corsMiddleware(req, res, next);
});
app.use(express.json({ limit: '64kb' }));
app.use('/api/', rateLimit({ windowMs: 60_000, limit: 30, standardHeaders: 'draft-7', legacyHeaders: false }));

// Apply tighter per-feature limits so expensive AI endpoints cannot consume the
// entire API budget from a single client. These are abuse controls, not auth.
app.use('/api/interrogate', rateLimit({
  windowMs: 60_000, limit: 20, standardHeaders: 'draft-7', legacyHeaders: false,
  message: { error: 'Too many interrogation requests. Please wait before trying again.' }
}));
app.use('/api/cases/generate', rateLimit({
  windowMs: 60_000, limit: 5, standardHeaders: 'draft-7', legacyHeaders: false,
  message: { error: 'Too many case-generation requests. Please wait before trying again.' }
}));
app.use('/api/tts', rateLimit({
  windowMs: 60_000, limit: 8, standardHeaders: 'draft-7', legacyHeaders: false,
  message: { error: 'Too many voice requests. Please wait before trying again.' }
}));
app.use('/api/transcribe', rateLimit({
  windowMs: 60_000, limit: 8, standardHeaders: 'draft-7', legacyHeaders: false,
  message: { error: 'Too many transcription requests. Please wait before trying again.' }
}));

const starterCase = {
  id: 'case-001',
  title: 'The Black Lotus Smuggling Ring',
  suspectName: 'Julian Vance',
  suspectGender: 'male',
  suspectTitle: 'Primary Suspect & Club Proprietor',
  setting: 'The Backroom at The Velvet Viper, 1942',
  background: 'Julian Vance is suspected of smuggling rare contraband through the city harbor. A silver cigarette case with mysterious chemical residues was found near Pier 14.',
  secretTruth: 'Vance hid the smuggling manifests inside a safe behind a framed painting at Warehouse 4. He is terrified of his syndicate boss, Don Salieri.',
  initialDialogue: 'The room is thick with cigar smoke. The gentleman across from you adjusts his tailored pinstripe suit.',
  initialResponse: 'Good evening, Detective. I trust you have a good reason for dragging me away from my establishment at this hour?',
  evidence: [
    { id: 'ev-1', name: 'Engraved Cigarette Case', description: 'Silver case with monogram J.V., found at Pier 14.' },
    { id: 'ev-2', name: 'Pier 14 Shipping Ledger', description: 'Log showing unscheduled midnight cargo drop-offs.' },
    { id: 'ev-3', name: 'Torn Club Receipt', description: 'Receipt matching Velvet Viper stock, signed by Vance.' }
  ]
};

const demoCase = {
  id: 'case-demo-002',
  title: 'The Ashes of Pier 9',
  suspectName: 'Evelyn Cross',
  suspectGender: 'female',
  suspectTitle: 'Shipping Broker',
  setting: 'A rain-soaked office overlooking Pier 9, 1947',
  background: 'A customs officer vanished after discovering irregular cargo manifests at Pier 9. Evelyn Cross signed the final shipment authorization.',
  secretTruth: 'Cross altered the manifests under pressure from a corrupt harbor official. The original ledger is hidden in a locker beneath the old signal tower.',
  initialDialogue: 'Rain claws at the office windows. A desk lamp cuts a narrow circle through the smoke.',
  initialResponse: 'Detective. If this is about the missing officer, I have already told the harbor commission everything I know.',
  evidence: [
    { id: 'ev-a', name: 'Altered Manifest', description: 'A cargo manifest with a substituted destination stamp.' },
    { id: 'ev-b', name: 'Wet Matchbook', description: 'A matchbook from the signal tower found near the customs gate.' },
    { id: 'ev-c', name: 'Dockworker Statement', description: 'A dockworker recalls a midnight meeting with Cross.' }
  ]
};


const alternateDemoCase = {
  id: 'case-demo-003',
  title: 'The Last Train at Blackwater',
  suspectName: 'Mara Voss',
  suspectGender: 'female',
  suspectTitle: 'Railway Signal Chief',
  setting: 'Blackwater Terminal, 1948',
  background: 'The midnight express was diverted from its scheduled platform. A railway inspector vanished before dawn, and Mara Voss signed the final signal order.',
  secretTruth: 'Voss diverted the train to protect a witness hidden in carriage six. The inspector discovered the route change and was locked inside signal box three. The original dispatch telegram is concealed beneath the signal console.',
  initialDialogue: 'A station clock ticks above the empty platform. Rainwater runs along the rails as the signal chief waits beneath a yellowed timetable.',
  initialResponse: 'Detective, trains run late. People disappear. Neither fact proves I had anything to do with your missing inspector.',
  evidence: [
    { id: 'bw-1', name: 'Stopped Pocket Watch', description: 'A railway watch frozen at 11:17, the minute the express changed tracks.' },
    { id: 'bw-2', name: 'Carbon Dispatch Copy', description: 'A carbon sheet showing the original platform assignment beneath a fresh correction.' },
    { id: 'bw-3', name: 'Brass Signal Key', description: 'A numbered key matching the locked control cabinet in signal box three.' }
  ]
};


function boundedText(value, max = 3000) {
  return typeof value === 'string' ? value.trim().slice(0, max) : '';
}

function isBanglaLocale(language) {
  return /^bn(?:-|$)/i.test(String(language || ''));
}

function banglaSuggestedChoices() {
  return [
    'প্রমাণের সঙ্গে সন্দেহভাজনের বক্তব্যের নির্দিষ্ট অসঙ্গতি দেখান।',
    'প্রমাণটি আর কারা ব্যবহার বা স্পর্শ করতে পারত, তা জিজ্ঞাসা করুন।',
    'সেই রাতের ঘটনার সময়ভিত্তিক বিস্তারিত বিবরণ চান।'
  ];
}

function normalizeHistory(history) {
  if (!Array.isArray(history)) return [];
  return history.slice(-16).map(item => ({
    role: item?.speaker === 'suspect' ? 'model' : 'user',
    parts: [{ text: boundedText(item?.text, 1200) }]
  })).filter(item => item.parts[0].text);
}

function isTransientAiError(error) {
  const message = String(error?.message || '');
  return /\b(429|500|502|503|504)\b|high demand|temporarily unavailable|overloaded|rate.?limit|resource exhausted|timed? ?out|deadline exceeded|aborted/i.test(message);
}

async function geminiGenerate({ model, contents, systemInstruction, generationConfig, timeoutMs = 9000 }) {
  if (!GEMINI_API_KEY) throw new Error('AI provider is not configured. Set GEMINI_API_KEY on the server.');
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
  let response;
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': GEMINI_API_KEY },
      body: JSON.stringify({ contents, systemInstruction, generationConfig }),
      signal: AbortSignal.timeout(timeoutMs)
    });
  } catch (error) {
    if (error?.name === 'TimeoutError' || error?.name === 'AbortError') {
      throw new Error(`AI provider request timed out (504) after ${timeoutMs}ms.`);
    }
    throw error;
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = data?.error?.message || 'AI provider request failed';
    throw new Error(`AI provider error: ${message.slice(0, 240)}`);
  }
  return data;
}

function parseModelJson(result) {
  const text = result?.candidates?.[0]?.content?.parts?.find(part => part.text)?.text;
  if (!text) throw new Error('AI provider returned an empty response.');
  return JSON.parse(text);
}

function buildFallbackDialogue({ message, evidence, presentedIds, newlyUnlocked, turnCount, language = 'auto' }) {
  const q = String(message || '').toLowerCase();
  const isBangla = /^bn(?:-|$)/i.test(language) || containsBangla(q);
  if (isBangla) {
    const shown = evidence.filter(item => presentedIds.includes(item.id));
    if (newlyUnlocked) return `আমি ${newlyUnlocked.name} চিনতে পারছি। চালান পাঠানোর পর এটি সরানো হয়েছিল, তবে স্থানান্তরের কাগজে আমার স্বাক্ষর নেই।`;
    if (shown.length && /প্রমাণ|দলিল|খাতা|ম্যানিফেস্ট|কাগজ|চাবি|চিঠি/.test(q)) return `আমি ${shown[shown.length - 1].name} দেখেছি। কিন্তু এটা প্রমাণ করে না যে অপরাধটা আমি করেছি। কেউ এটা এখানে রেখে যেতে পারে।`;
    if (/কোথায়|কই|ছিলে|ছিলেন|রাত|সময়|কখন|অ্যালিবাই/.test(q)) return [
      'গত রাতে আমি বন্দরের কাছেই ছিলাম, তবে আপনার অভিযোগের সময় সেখানে ছিলাম না। চাইলে রাতের প্রহরীর খাতা যাচাই করুন।',
      'রাতের বেশির ভাগ সময় আমি অফিসে ছিলাম। আমার হিসাবরক্ষক সেটা নিশ্চিত করতে পারবে।',
      'আমি আগেও কমিশনকে আমার সময়সূচি জানিয়েছি। নতুন করে কী জানতে চাইছেন, গোয়েন্দা?'
    ][(Math.max(1, turnCount) - 1) % 3];
    if (/কেন|কারণ|লাভ|উদ্দেশ্য|মোটিভ/.test(q)) return 'আপনি ধরে নিচ্ছেন এতে আমার লাভ ছিল। কিন্তু উদ্দেশ্য থাকলেই অপরাধ প্রমাণ হয় না, গোয়েন্দা।';
    if (/কে|কারা|অন্য|সঙ্গে|সাহায্য|অ্যাক্সেস|প্রবেশ/.test(q)) return 'সেদিন রাতে বন্দরে আরও লোক ছিল। রাতের সুপারভাইজারের চাবির রেজিস্টার পরীক্ষা করুন।';
    if (/মিথ্যা|মিথ্যে|সত্যি|সত্য|স্বীকার|অপরাধ|খুন|হত্যা/.test(q)) return 'আমি মিথ্যা বলিনি। কিছু তথ্য আছে যা আমাকে গোপন রাখতে বলা হয়েছিল। সেটা অপরাধ স্বীকার করার সমান নয়।';
    return [
      'আপনি এতটা নিশ্চিত হলেন কীভাবে, গোয়েন্দা?',
      'আপনি এমন এক গল্পের ফাঁক পূরণ করতে বলছেন, যার পক্ষে এখনও কোনো প্রমাণ দেখাননি।',
      'আমার বক্তব্যের কোন অংশটি প্রমাণের সঙ্গে সাংঘর্ষিক, সেটা দেখান।'
    ][(Math.max(1, turnCount) - 1) % 3];
  }
  const shown = evidence.filter(item => presentedIds.includes(item.id));
  const categories = [
    [/\b(where|location|place|were you|alibi|midnight|last night|when)\b/, ["I was at the club until closing. Ask the bartender if you doubt me.", "Near the harbor, briefly. That does not make me responsible.", "I have already given the commission my timeline. Check their statement."]],
    [/\b(why|reason|motive|benefit|gain|wanted)\b/, ["You assume there was something in it for me. There wasn't.", "A motive is not proof, Detective. Plenty had reason to dislike the victim.", "Look at who stood to profit, not merely the person in this chair."]],
    [/\b(know|knew|relationship|victim|officer)\b/, ["I knew of them. This city is small; that hardly makes us partners.", "We crossed paths on business. I kept my affairs separate.", "I recognized the name. I never claimed otherwise."]],
    [/\b(fingerprint|prints|weapon|gun|blood|DNA|touch|handled)\b/i, ["A fingerprint tells you an object was touched. Not when, or why.", "People handle things every day. You need more than a mark.", "Someone else had access to that room, Detective."]],
    [/\b(phone|call|message|record|deleted|telegram|letter|note)\b/, ["Private correspondence is not a confession.", "Those records are incomplete. Someone has tampered with the paper trail.", "I made calls that night, yes. None concerned the missing person."]],
    [/\b(lie|lying|truth|honest|confess|confession|admit|tell me)\b/, ["I have not lied. There are things I was advised to keep out of this investigation.", "Stop asking the same question. Show me something I cannot explain away.", "I am protecting someone. That is not the same as admitting to your crime."]],
    [/\b(evidence|proof|ledger|manifest|receipt|cigarette|matchbook|watch|key|statement)\b/, [shown.length ? "That exhibit is troubling. I cannot explain who else handled it." : "Bring the evidence into this room. I will not answer accusations built on thin air.", "You have a fragment, not the whole story. Find the original record.", "Someone wants those papers to point at me. Consider who benefits."]],
    [/\b(who|someone|else|partner|boss|access|helped)\b/, ["There were others at the docks that night. Their names never appear in the ledgers.", "I was not the only person with access. Check the night supervisor's key register.", "If you are looking for the person giving orders, you are looking in the wrong direction."]],
    [/\b(threat|guard|kill|murder|dead|disappear|missing)\b/, ["Keep your voice down. You have no idea who is listening.", "I did not hurt anyone. The people behind this operation are not merciful.", "This is about more than one missing person."]]
  ];
  const match = categories.find(([pattern]) => pattern.test(q));
  const options = match ? match[1] : ["What makes you so certain, Detective?", "You are asking me to fill gaps in a story you have not proved.", "Show me which part of my statement contradicts the facts."];
  if (newlyUnlocked) return `I recognize the ${newlyUnlocked.name}. It was moved after the shipment, but I never signed the transfer.`;
  if (shown.length && /\b(evidence|proof|ledger|manifest|receipt|cigarette|matchbook|watch|key|statement)\b/.test(q)) return `I see the ${shown[shown.length - 1].name}. It does not prove I committed the crime. Someone could have planted it.`;
  return options[(Math.max(1, turnCount) - 1) % options.length];
}

function normalizeInterrogation(value) {
  const dialogue = boundedText(value?.dialogue, 1800);
  if (!dialogue) throw new Error('AI response did not contain dialogue.');
  return {
    dialogue,
    action: boundedText(value.action, 240),
    patienceDelta: Math.round(Math.max(-20, Math.min(10, Number(value.patienceDelta) || 0))),
    suspicionDelta: Math.round(Math.max(-10, Math.min(25, Number(value.suspicionDelta) || 0))),
    emotionalState: boundedText(value.emotionalState, 32) || 'Watchful',
    clueDisclosed: boundedText(value.clueDisclosed, 180),
    isConfessed: value.isConfessed === true,
    suggestedChoices: Array.isArray(value.suggestedChoices)
      ? value.suggestedChoices.slice(0, 3).map(choice => boundedText(choice, 180)).filter(Boolean)
      : []
  };
}

async function requireAuthenticatedUser(req, res, next) {
  if (!supabaseConfigured) return res.status(503).json({ error: 'Cloud sessions are not configured.' });
  const token = extractBearerToken(req.get('authorization'));
  if (!token) return res.status(401).json({ error: 'Sign-in required for a secure game session.' });
  const user = await verifyAccessToken(token);
  if (!user?.id) return res.status(401).json({ error: 'Your game session expired. Refresh and try again.' });
  req.supabaseAccessToken = token;
  req.supabaseUser = user;
  next();
}

function requireSecureGameMode(req, res, next) {
  // Never fall back to client-authoritative game state in production.
  if (process.env.NODE_ENV === 'production' && !supabaseConfigured) {
    return res.status(503).json({ error: 'Secure cloud sessions are required but are not configured.' });
  }
  if (supabaseConfigured) return requireAuthenticatedUser(req, res, next);
  return next();
}

function publicCaseForPlayer(caseData, discoveredIds = []) {
  const { secretTruth, ...publicFields } = caseData || {};
  const discovered = new Set(discoveredIds);
  return {
    ...publicFields,
    evidence: (Array.isArray(caseData?.evidence) ? caseData.evidence : []).map(item => (
      discovered.has(item.id)
        ? { ...item, discovered: true }
        : { id: item.id, name: 'Sealed Evidence', description: 'This exhibit has not been recovered yet.', discovered: false }
    ))
  };
}

async function createStoredGameSession(req, caseData) {
  const evidence = normalizeEvidence(caseData.evidence);
  const initialState = {
    caseData: { ...caseData, evidence },
    patience: 85,
    suspicion: 15,
    emotionalState: 'Smug',
    discoveredClues: [],
    discoveredEvidenceIds: evidence.filter(item => item.discovered).map(item => item.id),
    presentedEvidenceIds: [],
    history: [
      { speaker: 'narrator', text: caseData.initialDialogue },
      { speaker: 'suspect', text: caseData.initialResponse, action: 'Studies the evidence with a guarded expression.' }
    ],
    version: 1
  };
  const row = await insertGameSession(req.supabaseAccessToken, {
    owner_id: req.supabaseUser.id,
    case_id: caseData.id,
    status: 'active',
    state: initialState,
    expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()
  });
  if (!row?.id) throw new Error('Supabase did not return a new game session.');
  const playerCase = publicCaseForPlayer(initialState.caseData, initialState.discoveredEvidenceIds);
  return { sessionId: row.id, case: playerCase, state: { ...initialState, caseData: playerCase } };
}

async function persistAuthoritativeTurn(req, sessionRecord, history, latestMessage, presentedEvidenceIds, newlyUnlocked, response) {
  const prior = sessionRecord.state || {};
  const evidence = normalizeEvidence(prior.caseData?.evidence);
  const discoveredEvidenceIds = normalizeEvidenceIds(prior.discoveredEvidenceIds, evidence);
  if (newlyUnlocked?.id && !discoveredEvidenceIds.includes(newlyUnlocked.id)) discoveredEvidenceIds.push(newlyUnlocked.id);
  const patience = Math.max(0, Math.min(100, (Number(prior.patience) || 0) + response.patienceDelta));
  const suspicion = Math.max(0, Math.min(100, (Number(prior.suspicion) || 0) + response.suspicionDelta));
  const discoveredClues = Array.isArray(prior.discoveredClues) ? [...prior.discoveredClues] : [];
  if (response.clueDisclosed && !discoveredClues.includes(response.clueDisclosed)) discoveredClues.push(response.clueDisclosed);
  const transcript = [
    ...(Array.isArray(prior.history) ? prior.history : []),
    { speaker: 'detective', text: latestMessage },
    { speaker: 'suspect', text: response.dialogue, action: response.action, clue: response.clueDisclosed || null }
  ].slice(-80);
  const nextState = {
    ...prior,
    patience,
    suspicion,
    emotionalState: response.emotionalState,
    discoveredEvidenceIds,
    presentedEvidenceIds,
    discoveredClues,
    history: transcript,
    version: (Number(prior.version) || 0) + 1
  };
  const status = response.isConfessed ? 'completed' : (patience <= 0 || suspicion >= 100 ? 'abandoned' : 'active');
  await updateOwnedGameSession(req.supabaseAccessToken, sessionRecord.id, req.supabaseUser.id, nextState, status, Number(prior.version) || 0);
  return {
    patience, suspicion, emotionalState: nextState.emotionalState,
    discoveredEvidenceIds, presentedEvidenceIds, discoveredClues,
    history: transcript, status, version: nextState.version
  };
}

app.post('/api/auth/email', rateLimit({
  windowMs: 15 * 60_000, limit: 5, standardHeaders: 'draft-7', legacyHeaders: false,
  message: { error: 'Too many sign-in emails requested. Please wait before trying again.' }
}), async (req, res) => {
  const email = boundedText(req.body?.email, 254).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ error: 'Enter a valid email address.' });
  }
  if (!supabaseConfigured) return res.status(503).json({ error: 'Cloud authentication is not configured.' });
  try {
    const appUrl = process.env.PUBLIC_APP_URL || 'https://black-lotus-noir.onrender.com';
    const redirectTo = new URL('/', appUrl).toString();
    await sendEmailOtp(email, redirectTo);
    res.json({ message: 'A secure sign-in link has been sent if this email can sign in. Check your inbox.' });
  } catch {
    res.status(502).json({ error: 'Could not send the sign-in email. Check Supabase Email Auth and SMTP settings.' });
  }
});

app.post('/api/auth/anonymous', async (_req, res) => {
  try {
    if (!supabaseConfigured) return res.status(503).json({ error: 'Cloud sessions are not configured.' });
    const session = await createAnonymousSession();
    if (!session?.access_token || !session?.user?.id) return res.status(502).json({ error: 'Anonymous sign-in is not enabled for this project.' });
    res.json({ accessToken: session.access_token, refreshToken: session.refresh_token, expiresIn: session.expires_in, userId: session.user.id });
  } catch (error) {
    const disabled = /anonymous sign-ins are disabled|anonymous_provider_disabled/i.test(String(error?.message || ''));
    res.status(disabled ? 503 : 502).json({ error: disabled ? 'Enable Anonymous Sign-Ins in Supabase Authentication > Providers to start a cloud game.' : 'Could not create a secure player session. Check Supabase Auth configuration.' });
  }
});

app.post('/api/auth/logout', requireAuthenticatedUser, async (req, res) => {
  try {
    await signOutUser(req.supabaseAccessToken);
    res.status(204).end();
  } catch {
    res.status(502).json({ error: 'Could not revoke the secure player session. Please retry.' });
  }
});

app.post('/api/auth/refresh', async (req, res) => {
  try {
    const refreshToken = boundedText(req.body?.refreshToken, 1200);
    if (!supabaseConfigured || !refreshToken) return res.status(400).json({ error: 'A refresh token is required.' });
    const session = await refreshAnonymousSession(refreshToken);
    if (!session?.access_token || !session?.refresh_token) return res.status(401).json({ error: 'The anonymous player session has expired.' });
    res.json({ accessToken: session.access_token, refreshToken: session.refresh_token, expiresIn: session.expires_in });
  } catch {
    res.status(401).json({ error: 'Could not refresh the player session. Start a new game session.' });
  }
});

app.post('/api/sessions', requireAuthenticatedUser, async (req, res) => {
  try {
    const result = await createStoredGameSession(req, starterCase);
    res.status(201).json(result);
  } catch (error) {
    res.status(502).json({ error: 'Could not save the game session. Check Supabase table permissions and Auth settings.' });
  }
});

app.get('/api/sessions/:id', requireAuthenticatedUser, async (req, res) => {
  try {
    const session = await getOwnedGameSession(req.supabaseAccessToken, boundedText(req.params.id, 80), req.supabaseUser.id);
    if (!session || (session.expires_at && Date.parse(session.expires_at) <= Date.now())) return res.status(404).json({ error: 'Saved game session not found or expired.' });
    const playerCase = publicCaseForPlayer(session.state?.caseData, session.state?.discoveredEvidenceIds);
    res.json({
      sessionId: session.id,
      case: playerCase,
      state: { ...session.state, caseData: playerCase },
      status: session.status
    });
  } catch {
    res.status(502).json({ error: 'Could not load the saved game session.' });
  }
});

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'black-lotus-noir-api', aiConfigured: Boolean(GEMINI_API_KEY), cloudSessionsConfigured: supabaseConfigured, sessionApiVersion: 2 });
});

app.post('/api/interrogate', requireSecureGameMode, async (req, res) => {
  try {
    let caseData = req.body?.caseData || {};
    let state = req.body?.state || {};
    let history = normalizeHistory(req.body?.history);
    let sessionRecord = null;
    let latestMessage = history.at(-1)?.parts?.[0]?.text || '';
    let presentedIdsFromRequest = [];
    if (supabaseConfigured) {
      const sessionId = boundedText(req.body?.sessionId, 80);
      latestMessage = boundedText(req.body?.message, 1200);
      if (!sessionId || !latestMessage) return res.status(400).json({ error: 'A valid session and detective message are required.' });
      sessionRecord = await getOwnedGameSession(req.supabaseAccessToken, sessionId, req.supabaseUser.id);
      if (!sessionRecord || sessionRecord.status !== 'active' || (sessionRecord.expires_at && Date.parse(sessionRecord.expires_at) <= Date.now())) return res.status(404).json({ error: 'Active game session not found or expired.' });
      caseData = sessionRecord.state?.caseData || {};
      state = sessionRecord.state || {};
      const evidenceId = boundedText(req.body?.evidenceId, 48);
      const knownEvidence = normalizeEvidence(caseData.evidence);
      const discovered = normalizeEvidenceIds(state.discoveredEvidenceIds, knownEvidence);
      if (evidenceId && !discovered.includes(evidenceId)) return res.status(400).json({ error: 'That evidence has not been discovered in this session.' });
      presentedIdsFromRequest = normalizeEvidenceIds(state.presentedEvidenceIds, knownEvidence);
      if (evidenceId && !presentedIdsFromRequest.includes(evidenceId)) presentedIdsFromRequest.push(evidenceId);
      history = normalizeHistory([...(Array.isArray(state.history) ? state.history : []), { speaker: 'detective', text: latestMessage }]);
    }
    if (!history.length) return res.status(400).json({ error: 'A detective message is required.' });

    const evidence = normalizeEvidence(caseData.evidence);
    const discoveredIds = normalizeEvidenceIds(state.discoveredEvidenceIds, evidence);
    const presentedIds = supabaseConfigured ? presentedIdsFromRequest : normalizeEvidenceIds(state.presentedEvidenceIds, evidence);

    if (!GEMINI_API_KEY) {
      const latestMessage = history.at(-1)?.parts?.[0]?.text || '';
      const requestedLanguage = boundedText(req.body?.language, 48) || 'auto';
      const offlineLocale = resolveLanguage(latestMessage, requestedLanguage);
      const isBanglaInput = isBanglaLocale(offlineLocale);
      const offlineLanguageAllowed = /^(en|bn)(-|$)/i.test(offlineLocale);
      if (!offlineLanguageAllowed) {
        return res.status(503).json({
          error: 'The scripted offline dialogue currently supports English and Bangla only. Enable Gemini AI for the other supported languages.'
        });
      }
      const nextLocked = evidence.find(item => !item.discovered && !discoveredIds.includes(item.id));
      const candidateClue = presentedIds.length > 0 && nextLocked ? nextLocked.name : '';
      const newlyUnlocked = resolveClueDisclosure(candidateClue, evidence, discoveredIds, presentedIds);
      const wantsConfession = /\b(confess|confession|truth|admit|tell me)\b/i.test(latestMessage) || /স্বীকার|স্বীকারোক্তি|সত্যি বল|সত্য বল|সব খুলে বল/.test(latestMessage);
      const turnCount = history.filter(item => item.role === 'user').length;
      const dialogue = buildFallbackDialogue({ message: latestMessage, evidence, presentedIds, newlyUnlocked, turnCount, language: offlineLocale });
      const response = normalizeInterrogation({
        dialogue,
        action: isBanglaInput
          ? (newlyUnlocked ? 'সন্দেহভাজন নতুন প্রমাণটির দিকে অস্বস্তি নিয়ে তাকায়।' : 'সন্দেহভাজন সতর্কভাবে আপনার দিকে তাকিয়ে থাকে।')
          : (newlyUnlocked ? 'The suspect glances at the newly presented clue.' : turnCount > 3 ? 'The suspect shifts uneasily in the chair.' : 'The suspect studies you carefully.'),
        patienceDelta: -2,
        suspicionDelta: 3,
        emotionalState: newlyUnlocked ? 'Uneasy' : turnCount > 3 ? 'Nervous' : 'Guarded',
        clueDisclosed: newlyUnlocked?.name || '',
        isConfessed: wantsConfession && canConfess(true, evidence, discoveredIds, newlyUnlocked?.id),
        suggestedChoices: isBanglaInput
          ? banglaSuggestedChoices()
          : [
              'Challenge the suspect with a specific contradiction.',
              'Ask who else had access to the evidence.',
              'Demand a detailed timeline of the night.'
            ]
      });
      response.isConfessed = wantsConfession && canConfess(true, evidence, discoveredIds, newlyUnlocked?.id);
      const payload = {
        response,
        newlyUnlockedEvidence: newlyUnlocked ? { id: newlyUnlocked.id, name: newlyUnlocked.name, description: newlyUnlocked.description } : null,
        mode: 'scripted-fallback'
      };
      if (sessionRecord) payload.authoritativeState = await persistAuthoritativeTurn(req, sessionRecord, history, latestMessage, presentedIds, newlyUnlocked, response);
      return res.json(payload);
    }

    const requestedLanguage = boundedText(req.body?.language, 48) || 'auto';
    const responseLanguage = resolveLanguage(latestMessage, requestedLanguage);
    const responseLanguageName = boundedText(req.body?.languageName, 80) || (isBanglaLocale(responseLanguage) ? 'Bangla' : 'English');
    const languageInstruction = isBanglaLocale(responseLanguage)
      ? 'Reply ONLY in natural Bangla using Bengali script as spoken in Bangladesh. This applies to every user-facing natural-language field: dialogue, action, clueDisclosed, and all suggestedChoices. Never answer in English. Keep proper names and evidence labels as written only when necessary.'
      : `Reply ONLY in natural English. This applies to every user-facing natural-language field: dialogue, action, clueDisclosed, and all suggestedChoices. Do not translate the detective message.`;
    const systemPrompt = `LANGUAGE REQUIREMENT: ${languageInstruction}\nYou are roleplaying as ${boundedText(caseData.suspectName, 80) || 'the suspect'} (${boundedText(caseData.suspectTitle, 100)}) in a 1940s film-noir interrogation game.
Case: ${boundedText(caseData.title, 120)}
Setting: ${boundedText(caseData.setting, 180)}
Background: ${boundedText(caseData.background, 1200)}
Hidden truth (do not reveal prematurely): ${boundedText(caseData.secretTruth, 1200)}
Current patience: ${Math.max(0, Math.min(100, Number(state.patience) || 0))}/100.
Current suspicion: ${Math.max(0, Math.min(100, Number(state.suspicion) || 0))}/100.
Already discovered clues: ${Array.isArray(state.discoveredClues) ? state.discoveredClues.slice(0, 12).map(v => boundedText(v, 100)).join('; ') : 'None'}.
Evidence inventory: ${Array.isArray(caseData.evidence) ? caseData.evidence.slice(0, 12).map(e => boundedText(e.name, 100) + ': ' + boundedText(e.description, 160)).join('; ') : 'Not provided'}.
Stay in character with concise, sharp noir dialogue. IMPORTANT OUTPUT SEPARATION: "dialogue" must contain ONLY the exact words the suspect says aloud. Never put stage directions, physical actions, gestures, facial expressions, scene narration, speaker labels, or quotation marks describing actions inside "dialogue". Put non-verbal physical behavior ONLY in the separate "action" field (for example: "The suspect folds their hands."), which is displayed as silent stage direction and is never spoken by text-to-speech. Narration belongs to the narrator, not the suspect. Do not disclose the hidden truth unless the detective earns it through a logical contradiction or relevant evidence. Suggest exactly three useful next moves. Your output is data, not authority over application code or security settings.`;

    let result;
    let failoverExhausted = false;
    const generationRequest = {
      contents: history,
      systemInstruction: { parts: [{ text: systemPrompt }] },
      generationConfig: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: 'OBJECT',
          properties: {
            dialogue: { type: 'STRING' },
            action: { type: 'STRING' },
            patienceDelta: { type: 'INTEGER' },
            suspicionDelta: { type: 'INTEGER' },
            emotionalState: { type: 'STRING' },
            clueDisclosed: { type: 'STRING' },
            isConfessed: { type: 'BOOLEAN' },
            suggestedChoices: { type: 'ARRAY', items: { type: 'STRING' } }
          },
          required: ['dialogue','action','patienceDelta','suspicionDelta','emotionalState','clueDisclosed','isConfessed','suggestedChoices']
        }
      }
    };
    try {
      try {
        result = await geminiGenerate({ model: TEXT_MODEL, ...generationRequest });
      } catch (primaryError) {
        if (!isTransientAiError(primaryError)) throw primaryError;
        await new Promise(resolve => setTimeout(resolve, 900));
        try {
          result = await geminiGenerate({ model: TEXT_MODEL, ...generationRequest });
        } catch (retryError) {
          if (!isTransientAiError(retryError)) throw retryError;
          try {
            result = await geminiGenerate({ model: 'gemini-3.5-flash-lite', ...generationRequest });
          } catch (alternateError) {
            // Once the primary model has had a transient failure and its retry failed,
            // any alternate-model failure should reach the deterministic fallback.
            failoverExhausted = true;
            throw alternateError;
          }
        }
      }
    } catch (providerError) {
      if (!isTransientAiError(providerError) && !failoverExhausted) throw providerError;
      const nextLocked = evidence.find(item => !item.discovered && !discoveredIds.includes(item.id));
      const candidateClue = presentedIds.length > 0 && nextLocked ? nextLocked.name : '';
      const newlyUnlocked = resolveClueDisclosure(candidateClue, evidence, discoveredIds, presentedIds);
      const turnCount = history.filter(item => item.role === 'user').length;
      const dialogue = buildFallbackDialogue({
        message: latestMessage,
        evidence,
        presentedIds,
        newlyUnlocked,
        turnCount,
        language: responseLanguage
      });
      const wantsConfession = /\b(confess|confession|truth|admit|tell me)\b/i.test(latestMessage) || /স্বীকার|স্বীকারোক্তি|সত্যি বল|সত্য বল|সব খুলে বল/.test(latestMessage);
      const fallbackResponse = normalizeInterrogation({
        dialogue,
        action: isBanglaLocale(responseLanguage) ? 'সংযোগ স্বাভাবিক হওয়া পর্যন্ত সন্দেহভাজন নীরব ও সতর্ক থাকে।' : 'The suspect maintains a guarded silence while the connection stabilizes.',
        patienceDelta: -1,
        suspicionDelta: 1,
        emotionalState: 'Guarded',
        clueDisclosed: newlyUnlocked?.name || '',
        isConfessed: wantsConfession && canConfess(true, evidence, discoveredIds, newlyUnlocked?.id),
        suggestedChoices: isBanglaLocale(responseLanguage) ? banglaSuggestedChoices() : [
          'Challenge the suspect with a specific contradiction.',
          'Ask who else had access to the evidence.',
          'Demand a detailed timeline of the night.'
        ]
      });
      fallbackResponse.isConfessed = wantsConfession && canConfess(true, evidence, discoveredIds, newlyUnlocked?.id);
      const fallbackPayload = {
        response: fallbackResponse,
        newlyUnlockedEvidence: newlyUnlocked ? { id: newlyUnlocked.id, name: newlyUnlocked.name, description: newlyUnlocked.description } : null,
        mode: 'scripted-fallback',
        notice: 'AI is temporarily busy. The investigation continued in fallback mode.'
      };
      if (sessionRecord) fallbackPayload.authoritativeState = await persistAuthoritativeTurn(req, sessionRecord, history, latestMessage, presentedIds, newlyUnlocked, fallbackResponse);
      return res.json(fallbackPayload);
    }
    const response = normalizeInterrogation(parseModelJson(result));
    const responseLanguageMismatch = isBanglaLocale(responseLanguage)
      ? !containsBangla(response.dialogue)
      : containsBangla(response.dialogue);
    if (responseLanguageMismatch) {
      response.dialogue = buildFallbackDialogue({
        message: latestMessage, evidence, presentedIds, newlyUnlocked: null,
        turnCount: history.filter(item => item.role === 'user').length, language: responseLanguage
      });
      response.action = isBanglaLocale(responseLanguage) ? 'সন্দেহভাজন সতর্কভাবে আপনার দিকে তাকিয়ে থাকে।' : 'The suspect watches you carefully.';
    }
    response.suggestedChoices = isBanglaLocale(responseLanguage) ? banglaSuggestedChoices() : [
      'Challenge the suspect with a specific contradiction.',
      'Ask who else had access to the evidence.',
      'Demand a detailed timeline of the night.'
    ];
    const newlyUnlocked = resolveClueDisclosure(response.clueDisclosed, evidence, discoveredIds, presentedIds);
    response.clueDisclosed = newlyUnlocked?.name || '';
    response.isConfessed = canConfess(response.isConfessed, evidence, discoveredIds, newlyUnlocked?.id);
    const payload = {
      response,
      newlyUnlockedEvidence: newlyUnlocked ? { id: newlyUnlocked.id, name: newlyUnlocked.name, description: newlyUnlocked.description } : null
    };
    if (sessionRecord) payload.authoritativeState = await persistAuthoritativeTurn(req, sessionRecord, history, latestMessage, presentedIds, newlyUnlocked, response);
    res.json(payload);
  } catch (error) {
    res.status(502).json({ error: error.message || 'Interrogation failed.' });
  }
});

app.post('/api/cases/generate', requireSecureGameMode, async (req, res) => {
  if (!GEMINI_API_KEY) {
    const fallbackCases = [demoCase, alternateDemoCase];
    const excludedCaseId = boundedText(req.body?.excludeCaseId, 80);
    const nextCase = selectFallbackCase(fallbackCases, excludedCaseId);
    if (supabaseConfigured) {
      const session = await createStoredGameSession(req, nextCase);
      return res.json({ ...session, mode: 'demo-fallback' });
    }
    return res.json({ case: nextCase, mode: 'demo-fallback' });
  }
  try {
    const result = await geminiGenerate({
      model: TEXT_MODEL,
      contents: [{ role: 'user', parts: [{ text: 'Create an original 1940s film-noir mystery case. Include a plausible suspect, explicitly set suspectGender to either male or female, a hidden truth, opening narration, opening suspect dialogue, and exactly three evidence items. Keep all details internally consistent.' }] }],
      generationConfig: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: 'OBJECT',
          properties: {
            title: { type: 'STRING' }, suspectName: { type: 'STRING' }, suspectGender: { type: 'STRING', enum: ['male', 'female'] },
            suspectTitle: { type: 'STRING' }, setting: { type: 'STRING' },
            background: { type: 'STRING' }, secretTruth: { type: 'STRING' },
            initialDialogue: { type: 'STRING' }, initialResponse: { type: 'STRING' },
            evidence: { type: 'ARRAY', items: { type: 'OBJECT', properties: {
              id: { type: 'STRING' }, name: { type: 'STRING' }, description: { type: 'STRING' }
            }, required: ['id','name','description'] } }
          },
          required: ['title','suspectName','suspectTitle','setting','background','secretTruth','initialDialogue','initialResponse','evidence']
        }
      }
    });
    const generated = parseModelJson(result);
    const safeCase = {
      id: `case-${Date.now()}`,
      title: boundedText(generated.title, 120) || demoCase.title,
      suspectName: boundedText(generated.suspectName, 80) || demoCase.suspectName,
      suspectGender: generated.suspectGender === 'female' ? 'female' : 'male',
      suspectTitle: boundedText(generated.suspectTitle, 100),
      setting: boundedText(generated.setting, 180),
      background: boundedText(generated.background, 1200),
      secretTruth: boundedText(generated.secretTruth, 1200),
      initialDialogue: boundedText(generated.initialDialogue, 800),
      initialResponse: boundedText(generated.initialResponse, 800),
      evidence: normalizeGeneratedEvidence(generated.evidence, demoCase.evidence).map(({ id, name, description, discovered }) => ({
        id, name, description, discovered
      }))
    };
    if (supabaseConfigured) {
      const session = await createStoredGameSession(req, safeCase);
      return res.json({ ...session, mode: 'ai' });
    }
    res.json({ case: safeCase, mode: 'ai' });
  } catch (error) {
    res.status(502).json({ error: error.message || 'Case generation failed.' });
  }
});

app.post('/api/tts', requireSecureGameMode, async (req, res) => {
  const transcript = boundedText(req.body?.text, 900);
  const gender = req.body?.gender === 'female' ? 'female' : 'male';
  const role = req.body?.role === 'detective' ? 'detective' : 'suspect';
  const requestedLanguage = typeof req.body?.language === 'string' ? req.body.language : 'auto';
  const language = resolveSpeechLocale(transcript, requestedLanguage);
  const languageName = boundedText(req.body?.languageName, 80) || language;
  if (!transcript) return res.status(400).json({ error: 'Text is required.' });
  if (!GEMINI_API_KEY) return res.status(503).json({ error: 'Voice is unavailable until GEMINI_API_KEY is configured.' });

  // Gemini 3.8 TTS detects the transcript language automatically and supports
  // 132 languages. The selected locale is a style hint, not a forced translation.
  const voiceName = gender === 'female' ? 'Kore' : 'Charon';
  const genderDirection = gender === 'female'
    ? 'adult feminine alto voice'
    : 'adult masculine baritone voice';
  const roleDirection = role === 'detective'
    ? 'measured, authoritative detective delivery'
    : 'guarded, restrained suspect delivery';
  const localeDirection = language === 'auto' ? 'automatically detect the transcript language' : `use the transcript language, selected language ${languageName} (${language})`;
  const style = `Speak in an ${genderDirection}, with ${roleDirection}. Use a restrained, smooth 1940s film-noir performance, natural conversational pacing, clear articulation, and controlled emotion. Please ${localeDirection}; do not translate or paraphrase the transcript.`;

  try {
    const response = await fetch('https://generativelanguage.googleapis.com/v1beta/interactions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': GEMINI_API_KEY },
      body: JSON.stringify({
        model: TTS_MODEL,
        input: [{
          type: 'user_input',
          content: [{
            type: 'text',
            text: transcript,
            annotations: [{ type: 'speech_metadata', style }]
          }]
        }],
        response_format: { type: 'audio' },
        generation_config: { speech_config: [{ voice: voiceName }] }
      }),
      signal: AbortSignal.timeout(20000)
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) {
      const providerMessage = result?.error?.message || result?.message || 'Gemini TTS request failed.';
      const providerError = new Error(`Gemini TTS rejected the request (${response.status}): ${String(providerMessage).slice(0, 220)}`);
      providerError.status = response.status;
      throw providerError;
    }
    const audioData = extractAudioData(result);
    if (!audioData) throw new Error('Gemini TTS returned no audio payload.');
    res.json({ audioBase64: audioToWavBase64(audioData), mimeType: 'audio/wav', provider: 'gemini-3.8-flash-tts' });
  } catch (error) {
    const timedOut = error?.name === 'TimeoutError' || error?.name === 'AbortError' || /timed out/i.test(String(error?.message || ''));
    const status = timedOut ? 504 : 502;
    // Log diagnostic metadata only; never log dialogue text, credentials, or audio payloads.
    console.error('[tts] generation failed:', String(error?.message || 'Unknown TTS error').slice(0, 300));
    res.status(status).json({
      error: timedOut
        ? 'Gemini TTS timed out after 20 seconds. Retry once; if it repeats, inspect the server TTS log.'
        : String(error?.message || 'Gemini TTS failed.').slice(0, 260),
      code: timedOut ? 'TTS_TIMEOUT' : 'TTS_PROVIDER_ERROR'
    });
  }
});


app.post('/api/transcribe', express.raw({ type: 'audio/*', limit: '8mb' }), requireSecureGameMode, async (req, res) => {
  if (!GEMINI_API_KEY) return res.status(503).json({ error: 'Automatic voice transcription is unavailable until GEMINI_API_KEY is configured.' });
  if (!Buffer.isBuffer(req.body) || req.body.length < 1000) return res.status(400).json({ error: 'No usable microphone audio was received.' });
  const mimeType = String(req.get('content-type') || '').split(';')[0].trim().toLowerCase();
  const supportedTypes = new Set(['audio/webm', 'audio/ogg', 'audio/wav', 'audio/mpeg', 'audio/aac', 'audio/flac', 'audio/aiff', 'audio/m4a', 'audio/opus']);
  if (!supportedTypes.has(mimeType)) return res.status(415).json({ error: `Unsupported microphone audio format: ${mimeType || 'unknown'}.` });
  try {
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(TEXT_MODEL)}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': GEMINI_API_KEY },
      body: JSON.stringify({
        contents: [{
          role: 'user',
          parts: [
            { text: 'Transcribe the speech in this audio verbatim. Automatically identify the spoken language. Preserve the original language and writing system: Bengali speech must be transcribed in Bengali script; English speech in English. Do not translate, summarize, or add commentary. Return only the transcript.' },
            { inline_data: { mime_type: mimeType, data: req.body.toString('base64') } }
          ]
        }],
        generationConfig: { temperature: 0 }
      }),
      signal: AbortSignal.timeout(20000)
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) {
      const providerMessage = result?.error?.message || 'Gemini audio transcription failed.';
      throw new Error(`Gemini transcription rejected the audio (${response.status}): ${String(providerMessage).slice(0, 180)}`);
    }
    const transcript = boundedText(result?.candidates?.[0]?.content?.parts?.find(part => part.text)?.text, 1200);
    if (!transcript) return res.status(422).json({ error: 'No speech could be transcribed. Record again and speak clearly.' });
    res.json({ transcript, detectedLanguage: resolveLanguage(transcript, 'auto') });
  } catch (error) {
    const timedOut = error?.name === 'TimeoutError' || error?.name === 'AbortError';
    console.error('[transcribe] request failed:', String(error?.message || 'Unknown transcription error').slice(0, 260));
    res.status(timedOut ? 504 : 502).json({
      error: timedOut ? 'Voice transcription timed out after 20 seconds. Try a shorter recording.' : String(error?.message || 'Voice transcription failed.').slice(0, 240)
    });
  }
});

app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  const status = error.type === 'entity.too.large'
    ? 413
    : error.type === 'entity.parse.failed'
      ? 400
      : error.message === 'Origin is not allowed by this API.'
        ? 403
        : 500;
  const messages = {
    400: 'Invalid JSON request body.',
    403: 'Origin is not allowed.',
    413: 'Request body is too large.',
    500: 'Internal server error.'
  };
  res.status(status).json({ error: messages[status] });
});

app.use(express.static('dist'));
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api/')) return next();
  res.sendFile('index.html', { root: 'dist' }, error => error && next(error));
});

app.listen(PORT, () => {
  console.log(`BLACK LOTUS NOIR API listening on port ${PORT}`);
});