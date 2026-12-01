import React, { useEffect, useRef, useState } from 'react';
import { loadGame, saveGame, loadArchive, upsertArchive } from './persistence.js';
import { VOICE_LANGUAGES } from './languages.js';
import { resolveSpeechLocale } from '../server/language.js';
import {
  Volume2, VolumeX, Sparkles, BookOpen, FileText, Send, RefreshCw, LogOut,
  CheckCircle2, User, Search, Flame, X, ChevronRight, ShieldAlert, Mic, MicOff, Archive, Clock, RotateCcw, Copy, Download, Languages, MessageSquare, Lightbulb
} from 'lucide-react';

const DEFAULT_CASE = {
  id: 'case-001',
  title: 'The Black Lotus Smuggling Ring',
  suspectName: 'Julian Vance',
  suspectGender: 'male',
  suspectTitle: 'Primary Suspect & Club Proprietor',
  setting: 'The Backroom at The Velvet Viper, 1942',
  background: 'Julian Vance is suspected of smuggling rare contraband through the city harbor. A silver cigarette case with mysterious chemical residues was found near Pier 14.',
  initialDialogue: 'The room is thick with cigar smoke. The gentleman across from you adjusts his tailored pinstripe suit.',
  initialResponse: 'Good evening, Detective. I trust you have a good reason for dragging me away from my establishment at this hour?',
  evidence: [
    { id: 'ev-1', name: 'Engraved Cigarette Case', description: 'Silver case with monogram J.V., found at Pier 14.', discovered: true },
    { id: 'ev-2', name: 'Pier 14 Shipping Ledger', description: 'Log showing unscheduled midnight cargo drop-offs.', discovered: true },
    { id: 'ev-3', name: 'Torn Club Receipt', description: 'Receipt matching Velvet Viper stock, signed by Vance.', discovered: false }
  ]
};



const INITIAL_CHOICES = [
  "Start gently: 'Nice suit, Vance. Tailored locally?'",
  "Direct approach: 'Where were you at midnight last night?'",
  "Present evidence: 'Care to explain this silver cigarette case?'"
];

async function refreshAuthToken() {
  const refreshToken = localStorage.getItem('bln_supabase_refresh_token');
  if (!refreshToken) return null;
  const response = await fetch('/api/auth/refresh', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refreshToken })
  });
  if (!response.ok) return null;
  const session = await response.json();
  localStorage.setItem('bln_supabase_access_token', session.accessToken);
  localStorage.setItem('bln_supabase_refresh_token', session.refreshToken);
  return session.accessToken;
}

async function apiRequest(path, body, signal) {
  let token = localStorage.getItem('bln_supabase_access_token');
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  let response = await fetch(path, { method: 'POST', headers, body: JSON.stringify(body), signal });
  if (response.status === 401 && localStorage.getItem('bln_supabase_refresh_token')) {
    token = await refreshAuthToken();
    if (token) response = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify(body), signal });
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || `Request failed (${response.status})`);
  return data;
}

async function apiAudioRequest(blob) {
  const send = token => fetch('/api/transcribe', {
    method: 'POST',
    headers: { 'Content-Type': blob.type || 'audio/webm', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: blob,
    signal: AbortSignal.timeout(25000)
  });
  let token = localStorage.getItem('bln_supabase_access_token');
  let response = await send(token);
  if (response.status === 401 && localStorage.getItem('bln_supabase_refresh_token')) {
    token = await refreshAuthToken();
    if (token) response = await send(token);
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || `Voice transcription failed (${response.status})`);
  return data;
}

function clamp(value, min, max) {
  const number = Number(value);
  return Number.isFinite(number) ? Math.min(max, Math.max(min, number)) : 0;
}

export default function NoirStory() {
  const savedGame = useRef(loadGame()).current;
  const [archiveItems, setArchiveItems] = useState(() => loadArchive());
  const [isArchiveOpen, setIsArchiveOpen] = useState(false);
  const [isConversationOpen, setIsConversationOpen] = useState(false);
  const [isSuggestionsOpen, setIsSuggestionsOpen] = useState(false);
  const [evidenceFilter, setEvidenceFilter] = useState('all');
  const [archiveFilter, setArchiveFilter] = useState('all');
  const [caseStatus, setCaseStatus] = useState(savedGame?.caseStatus || 'active');
  const [currentCase, setCurrentCase] = useState(savedGame?.currentCase || DEFAULT_CASE);
  const [sessionId, setSessionId] = useState(() => localStorage.getItem('bln_game_session_id') || null);
  const [gameState, setGameState] = useState(savedGame?.gameState || 'playing');
  const [patience, setPatience] = useState(savedGame?.patience ?? 85);
  const [suspicion, setSuspicion] = useState(savedGame?.suspicion ?? 15);
  const [emotionalState, setEmotionalState] = useState(savedGame?.emotionalState || 'Smug');
  const [history, setHistory] = useState(savedGame?.history || [
    { speaker: 'narrator', text: DEFAULT_CASE.initialDialogue },
    { speaker: 'suspect', text: DEFAULT_CASE.initialResponse, action: 'Studies the evidence with a guarded expression.' }
  ]);
  const [customInput, setCustomInput] = useState('');
  const [suggestedChoices, setSuggestedChoices] = useState(savedGame?.suggestedChoices || INITIAL_CHOICES);
  const [evidenceList, setEvidenceList] = useState(savedGame?.evidenceList || DEFAULT_CASE.evidence);
  const [discoveredClues, setDiscoveredClues] = useState(savedGame?.discoveredClues || []);
  const [discoveredEvidenceIds, setDiscoveredEvidenceIds] = useState(savedGame?.discoveredEvidenceIds || DEFAULT_CASE.evidence.filter(item => item.discovered).map(item => item.id));
  const [presentedEvidenceIds, setPresentedEvidenceIds] = useState(savedGame?.presentedEvidenceIds || []);
  const [selectedEvidence, setSelectedEvidence] = useState(null);
  const [isNotebookOpen, setIsNotebookOpen] = useState(false);
  const [isGeneratorOpen, setIsGeneratorOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isGeneratingCase, setIsGeneratingCase] = useState(false);
  const [audioEnabled, setAudioEnabled] = useState(false);
  const [detectiveGender, setDetectiveGender] = useState(savedGame?.detectiveGender || 'male');
  const [voiceLanguage, setVoiceLanguage] = useState(savedGame?.voiceLanguage && !['auto', 'bn-BD'].includes(savedGame.voiceLanguage) ? savedGame.voiceLanguage : 'auto');
  const [showAudioConsent, setShowAudioConsent] = useState(false);
  const [audioConsentAccepted, setAudioConsentAccepted] = useState(() => localStorage.getItem('bln_audio_consent_v1') === 'accepted');
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [isLiveMode, setIsLiveMode] = useState(false);
  const [error, setError] = useState('');
  const [authRequired, setAuthRequired] = useState(true);
  const [authEmail, setAuthEmail] = useState('');
  const [authNotice, setAuthNotice] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [logoutLoading, setLogoutLoading] = useState(false);
  const audioRef = useRef(null);
  const audioUrlRef = useRef(null);
  const messagesEndRef = useRef(null);
  const requestRef = useRef(null);
  const recognitionRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const mediaStreamRef = useRef(null);
  const recordingChunksRef = useRef([]);
  const recordingTimeoutRef = useRef(null);
  const audioConsentRef = useRef(localStorage.getItem('bln_audio_consent_v1') === 'accepted');
  const pendingHandsFreeRef = useRef(false);
  const liveModeRef = useRef(false);
  const handleDetectiveTurnRef = useRef(null);
  const startLiveListeningRef = useRef(null);

  useEffect(() => {
    saveGame({
      currentCase, gameState, patience, suspicion, emotionalState, history,
      suggestedChoices, evidenceList, discoveredClues, discoveredEvidenceIds, presentedEvidenceIds, caseStatus, detectiveGender, voiceLanguage
    });
    const snapshot = { id: currentCase.id, title: currentCase.title, suspectName: currentCase.suspectName, currentCase, gameState, patience, suspicion, emotionalState, history, suggestedChoices, evidenceList, discoveredClues, discoveredEvidenceIds, presentedEvidenceIds, caseStatus, detectiveGender, voiceLanguage, updatedAt: new Date().toISOString() };
    upsertArchive(snapshot);
    setArchiveItems(loadArchive());
  }, [currentCase, gameState, patience, suspicion, emotionalState, history, suggestedChoices, evidenceList, discoveredClues, discoveredEvidenceIds, presentedEvidenceIds, caseStatus, detectiveGender, voiceLanguage]);

  useEffect(() => {
    // Supabase magic links return the short-lived session in the URL fragment.
    const fragment = new URLSearchParams(window.location.hash.replace(/^#/, ''));
    const accessToken = fragment.get('access_token');
    const refreshToken = fragment.get('refresh_token');
    if (accessToken) {
      localStorage.setItem('bln_supabase_access_token', accessToken);
      if (refreshToken) localStorage.setItem('bln_supabase_refresh_token', refreshToken);
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    const initializeCloudSession = async () => {
      try {
        const token = localStorage.getItem('bln_supabase_access_token');
        if (!token) {
          // This product uses verified email magic-link accounts, not anonymous identities.
          setAuthRequired(true);
          return;
        }
        const savedSessionId = localStorage.getItem('bln_game_session_id');
        const result = savedSessionId
          ? await fetch(`/api/sessions/${encodeURIComponent(savedSessionId)}`, {
              headers: { Authorization: `Bearer ${token}` }
            }).then(async response => {
              if (!response.ok) throw new Error('Saved session unavailable');
              return response.json();
            }).catch(() => apiRequest('/api/sessions', {}))
          : await apiRequest('/api/sessions', {});
        if (cancelled || !result?.sessionId || !result?.case) return;
        setAuthRequired(false);
        setSessionId(result.sessionId);
        localStorage.setItem('bln_game_session_id', result.sessionId);
        const loadedState = result.state || {};
        setCurrentCase(result.case);
        setEvidenceList(result.case.evidence || []);
        setPatience(loadedState.patience ?? 85);
        setSuspicion(loadedState.suspicion ?? 15);
        setEmotionalState(loadedState.emotionalState || 'Smug');
        setDiscoveredClues(loadedState.discoveredClues || []);
        setDiscoveredEvidenceIds(loadedState.discoveredEvidenceIds || []);
        setPresentedEvidenceIds(loadedState.presentedEvidenceIds || []);
        setHistory(loadedState.history || [
          { speaker: 'narrator', text: result.case.initialDialogue },
          { speaker: 'suspect', text: result.case.initialResponse }
        ]);
        setGameState(result.status === 'completed' ? 'success' : result.status === 'abandoned' ? 'fail' : 'playing');
      } catch {
        setError('Cloud save could not be reached. You can still use the local demo while the connection is restored.');
      }
    };
    initializeCloudSession();
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [history, isLoading]);

  useEffect(() => () => {
    requestRef.current?.abort();
    recognitionRef.current?.stop();
    if (mediaRecorderRef.current?.state === 'recording') mediaRecorderRef.current.stop();
    mediaStreamRef.current?.getTracks().forEach(track => track.stop());
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.src = '';
    }
    if (audioUrlRef.current) URL.revokeObjectURL(audioUrlRef.current);
  }, []);

  const stopVoiceInput = () => {
    if (recordingTimeoutRef.current) window.clearTimeout(recordingTimeoutRef.current);
    recordingTimeoutRef.current = null;
    if (mediaRecorderRef.current?.state === 'recording') {
      mediaRecorderRef.current.stop();
      return;
    }
    recognitionRef.current?.stop();
    recognitionRef.current = null;
    setIsListening(false);
  };

  const startAutomaticVoiceInput = async (handsFree = false) => {
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setError('Automatic bilingual microphone input is not supported in this browser. Use Chrome or enter your message as text.');
      if (handsFree) { liveModeRef.current = false; setIsLiveMode(false); }
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true } });
      mediaStreamRef.current = stream;
      const preferredMime = ['audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus'].find(type => MediaRecorder.isTypeSupported?.(type));
      const recorder = new MediaRecorder(stream, preferredMime ? { mimeType: preferredMime } : undefined);
      mediaRecorderRef.current = recorder;
      recordingChunksRef.current = [];
      recorder.ondataavailable = event => { if (event.data?.size) recordingChunksRef.current.push(event.data); };
      recorder.onerror = () => {
        setError('Microphone recording failed. Check microphone permission and try again.');
        if (handsFree) { liveModeRef.current = false; setIsLiveMode(false); }
      };
      recorder.onstop = async () => {
        const blob = new Blob(recordingChunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        recordingChunksRef.current = [];
        mediaRecorderRef.current = null;
        mediaStreamRef.current?.getTracks().forEach(track => track.stop());
        mediaStreamRef.current = null;
        setIsListening(false);
        if (blob.size < 1000) {
          if (liveModeRef.current && handsFree) window.setTimeout(() => startLiveListeningRef.current?.(), 500);
          else setError('No clear speech was captured. Try recording again.');
          return;
        }
        try {
          const result = await apiAudioRequest(blob);
          const transcript = String(result.transcript || '').trim();
          if (!transcript) throw new Error('No speech could be transcribed. Please try again.');
          if (liveModeRef.current && handsFree) handleDetectiveTurnRef.current?.(transcript);
          else setCustomInput(previous => previous ? `${previous} ${transcript}` : transcript);
        } catch (err) {
          setError(err.message || 'Voice transcription failed.');
          if (liveModeRef.current && handsFree) window.setTimeout(() => startLiveListeningRef.current?.(), 700);
        }
      };
      recorder.start();
      setIsListening(true);
      // Bound each audio request to keep the free-tier Gemini payload small.
      recordingTimeoutRef.current = window.setTimeout(() => {
        if (recorder.state === 'recording') recorder.stop();
      }, 10000);
    } catch (err) {
      mediaStreamRef.current?.getTracks().forEach(track => track.stop());
      mediaStreamRef.current = null;
      setIsListening(false);
      setError(err.name === 'NotAllowedError' ? 'Microphone permission was blocked. Allow microphone access for this site.' : 'Could not access the microphone. Check browser permissions and try again.');
      if (handsFree) { liveModeRef.current = false; setIsLiveMode(false); }
    }
  };

  const startVoiceInput = (handsFree = false) => {
    if (!audioConsentRef.current) {
      pendingHandsFreeRef.current = handsFree;
      setShowAudioConsent(true);
      return;
    }
    if (isListening || recognitionRef.current || mediaRecorderRef.current) {
      stopVoiceInput();
      return;
    }
    if (voiceLanguage === 'auto') {
      void startAutomaticVoiceInput(handsFree);
      return;
    }
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setError('Speech recognition is not supported in this browser. Use automatic mode or enter your message as text.');
      if (handsFree) { liveModeRef.current = false; setIsLiveMode(false); }
      return;
    }
    try {
      const recognition = new SpeechRecognition();
      recognition.lang = voiceLanguage;
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;
      let receivedSpeech = false;
      recognition.onstart = () => setIsListening(true);
      recognition.onresult = event => {
        const transcript = event.results?.[0]?.[0]?.transcript?.trim();
        if (!transcript) return;
        receivedSpeech = true;
        if (liveModeRef.current && handsFree) {
          handleDetectiveTurnRef.current?.(transcript);
        } else {
          setCustomInput(previous => previous ? `${previous} ${transcript}` : transcript);
        }
      };
      recognition.onerror = event => {
        if (event.error === 'no-speech' && handsFree && liveModeRef.current) {
          setIsListening(false);
          return;
        }
        setError(event.error === 'not-allowed' || event.error === 'service-not-allowed'
          ? 'Microphone permission was blocked. Allow microphone access for this site in Chrome settings.'
          : `Voice input error: ${event.error || 'please try again'}.`);
        setIsListening(false);
        if (handsFree) { liveModeRef.current = false; setIsLiveMode(false); }
      };
      recognition.onend = () => {
        recognitionRef.current = null;
        setIsListening(false);
        // If the recognizer heard only silence, keep the hands-free session ready.
        if (liveModeRef.current && handsFree && !receivedSpeech) {
          window.setTimeout(() => {
            if (liveModeRef.current && !recognitionRef.current && !isLoading && !isSpeaking) {
              startLiveListeningRef.current?.();
            }
          }, 500);
        }
      };
      recognitionRef.current = recognition;
      recognition.start();
    } catch {
      recognitionRef.current = null;
      setIsListening(false);
      if (handsFree) { liveModeRef.current = false; setIsLiveMode(false); }
      setError('Could not start the microphone. Check Chrome microphone permission and try again.');
    }
  };

  const toggleLiveMode = () => {
    if (liveModeRef.current) {
      liveModeRef.current = false;
      setIsLiveMode(false);
      stopVoiceInput();
      stopAudio();
      return;
    }
    liveModeRef.current = true;
    setIsLiveMode(true);
    setAudioEnabled(true);
    setError('');
    startVoiceInput(true);
  };

  startLiveListeningRef.current = () => startVoiceInput(true);

  const stopAudio = () => {
    if (audioRef.current) audioRef.current.pause();
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    if (audioUrlRef.current) {
      URL.revokeObjectURL(audioUrlRef.current);
      audioUrlRef.current = null;
    }
    setIsSpeaking(false);
  };

  const speakText = async (text, gender = 'male', role = 'suspect', force = false) => {
    if ((!audioEnabled && !force) || !text) return;
    stopAudio();
    setIsSpeaking(true);
    const speechLocale = resolveSpeechLocale(text, voiceLanguage);
    const languageLabel = speechLocale.toLowerCase().startsWith('bn') ? 'Bangla' : speechLocale;

    // Start with the device TTS engine: it has no Gemini quota and can begin
    // speaking as soon as the dialogue arrives. Wait briefly for Android's
    // asynchronous voice registry before deciding that a locale is missing.
    try {
      if ('speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined') {
        let voices = window.speechSynthesis.getVoices();
        if (!voices.length) {
          await Promise.race([
            new Promise(resolve => {
              const done = () => resolve();
              window.speechSynthesis.addEventListener?.('voiceschanged', done, { once: true });
            }),
            new Promise(resolve => window.setTimeout(resolve, 1400))
          ]);
          voices = window.speechSynthesis.getVoices();
        }
        const languagePrefix = speechLocale.split('-')[0].toLowerCase();
        const localeVoices = voices.filter(voice => {
          const voiceLocale = String(voice.lang || '').toLowerCase();
          return voiceLocale === speechLocale.toLowerCase() || voiceLocale.startsWith(languagePrefix + '-');
        });
        if (localeVoices.length) {
          const utterance = new SpeechSynthesisUtterance(text);
          utterance.rate = 0.94;
          utterance.pitch = gender === 'female' ? 1.08 : 0.92;
          utterance.lang = speechLocale;
          const genderPattern = gender === 'female'
            ? /female|woman|zira|samantha|victoria|karen|susan|aria|jenny/i
            : /male|man|david|mark|daniel|guy|alex/i;
          utterance.voice = localeVoices.find(voice => genderPattern.test(voice.name))
            || localeVoices.find(voice => /natural|enhanced|premium/i.test(voice.name))
            || localeVoices[0];
          utterance.onend = () => {
            setIsSpeaking(false);
            if (liveModeRef.current) startLiveListeningRef.current?.();
          };
          utterance.onerror = event => {
            setIsSpeaking(false);
            setError(`Device voice playback failed (${event.error || 'unknown error'}).`);
            if (liveModeRef.current) startLiveListeningRef.current?.();
          };
          window.speechSynthesis.cancel();
          window.speechSynthesis.speak(utterance);
          return;
        }
      }
    } catch {
      // Continue to the server voice provider if the device engine is unavailable.
    }

    // Cloud TTS is a secondary option only; avoid spending the small free quota
    // when the phone already has a matching Bangla or English voice installed.
    try {
      const data = await apiRequest('/api/tts', {
        text, gender, role, language: speechLocale,
        languageName: languageLabel
      }, AbortSignal.timeout(22000));
      if (typeof data.audioBase64 !== 'string' || data.audioBase64.length < 100) {
        throw new Error('Gemini TTS returned an empty or invalid audio payload.');
      }
      const binary = atob(data.audioBase64);
      const bytes = Uint8Array.from(binary, c => c.charCodeAt(0));
      if (bytes.length < 44 || String.fromCharCode(...bytes.slice(0, 4)) !== 'RIFF' || String.fromCharCode(...bytes.slice(8, 12)) !== 'WAVE') {
        throw new Error('Gemini TTS response is not a valid WAV audio file.');
      }
      const blob = new Blob([bytes], { type: 'audio/wav' });
      const url = URL.createObjectURL(blob);
      audioUrlRef.current = url;
      audioRef.current = new Audio(url);
      audioRef.current.onended = () => {
        stopAudio();
        if (liveModeRef.current) startLiveListeningRef.current?.();
      };
      audioRef.current.onerror = () => {
        setIsSpeaking(false);
        setError('The generated audio could not be played by this browser.');
        if (liveModeRef.current) startLiveListeningRef.current?.();
      };
      await audioRef.current.play();
    } catch (err) {
      setIsSpeaking(false);
      const reason = String(err?.message || 'Unknown playback error').slice(0, 220);
      const deviceHint = speechLocale.toLowerCase().startsWith('bn')
        ? 'Install or enable a Bangla speech voice in Android Text-to-speech settings.'
        : 'Enable a matching speech voice in Android Text-to-speech settings.';
      setError(`Voice playback unavailable: ${reason}. ${deviceHint}`);
      if (liveModeRef.current) startLiveListeningRef.current?.();
    }
  };

  const applyCase = (newCase) => {
    const safeEvidence = Array.isArray(newCase.evidence)
      ? newCase.evidence.map((item, index) => ({
          id: String(item.id || `ev-${index + 1}`),
          name: String(item.name || `Evidence ${index + 1}`),
          description: String(item.description || ''),
          discovered: index < 2
        }))
      : [];
    const normalized = {
      ...DEFAULT_CASE,
      ...newCase,
      suspectGender: newCase.suspectGender === 'female' ? 'female' : 'male',
      id: String(newCase.id || `case-${Date.now()}`),
      evidence: safeEvidence
    };
    setCurrentCase(normalized);
    setCaseStatus('active');
    setEvidenceList(safeEvidence);
    setDiscoveredEvidenceIds(safeEvidence.filter(item => item.discovered).map(item => item.id));
    setPresentedEvidenceIds([]);
    setPatience(85);
    setSuspicion(15);
    setEmotionalState('Smug');
    setGameState('playing');
    setDiscoveredClues([]);
    setDiscoveredEvidenceIds(safeEvidence.filter(item => item.discovered).map(item => item.id));
    setPresentedEvidenceIds([]);
    setHistory([
      { speaker: 'narrator', text: normalized.initialDialogue },
      { speaker: 'suspect', text: normalized.initialResponse, action: 'Looks you up and down coolly.' }
    ]);
    setSuggestedChoices(INITIAL_CHOICES);
    setSelectedEvidence(null);
    setIsGeneratorOpen(false);
  };

  const handleDetectiveTurn = async (userText) => {
    if (!userText.trim() || isLoading || gameState !== 'playing') return;
    const evidence = selectedEvidence;
    const message = evidence
      ? `[Evidence presented: ${evidence.name}] ${userText.trim()}`
      : userText.trim();
    const prior = history.filter(item => ['detective', 'suspect'].includes(item.speaker));
    const updatedHistory = [...prior, { speaker: 'detective', text: message }];
    setHistory(prev => [...prev, { speaker: 'detective', text: message }]);
    setCustomInput('');
    setSelectedEvidence(null);
    setIsLoading(true);
    setError('');
    requestRef.current?.abort();
    const controller = new AbortController();
    requestRef.current = controller;

    try {
      const requestBody = sessionId
        ? { sessionId, message: userText.trim(), evidenceId: evidence?.id || null, language: voiceLanguage, languageName: VOICE_LANGUAGES.find(([name, code]) => code === voiceLanguage)?.[0] || 'Auto-detect' }
        : {
            caseData: {
              title: currentCase.title,
              suspectName: currentCase.suspectName,
              suspectTitle: currentCase.suspectTitle,
              setting: currentCase.setting,
              background: currentCase.background,
              secretTruth: currentCase.secretTruth,
              evidence: evidenceList
            },
            state: {
              patience, suspicion, discoveredClues,
              discoveredEvidenceIds,
              presentedEvidenceIds: evidence ? [...new Set([...presentedEvidenceIds, evidence.id])] : presentedEvidenceIds
            },
            history: updatedHistory,
            language: voiceLanguage,
            languageName: VOICE_LANGUAGES.find(([name, code]) => code === voiceLanguage)?.[0] || 'Auto-detect'
          };
      const result = await apiRequest('/api/interrogate', requestBody, controller.signal);

      const response = result.response;
      // Start speech generation immediately after the model response arrives, before UI state updates.
      const speechPromise = speakText(response.dialogue, currentCase.suspectGender || 'male', 'suspect');
      if (evidence) setPresentedEvidenceIds(prev => prev.includes(evidence.id) ? prev : [...prev, evidence.id]);
      if (result.newlyUnlockedEvidence?.id) {
        const unlocked = result.newlyUnlockedEvidence;
        setDiscoveredEvidenceIds(prev => prev.includes(unlocked.id) ? prev : [...prev, unlocked.id]);
        setEvidenceList(prev => prev.map(item => item.id === unlocked.id ? { ...item, discovered: true } : item));
      }
      const authoritative = result.authoritativeState;
      const nextPatience = authoritative?.patience ?? clamp(patience + clamp(response.patienceDelta, -20, 10), 0, 100);
      const nextSuspicion = authoritative?.suspicion ?? clamp(suspicion + clamp(response.suspicionDelta, -10, 25), 0, 100);
      if (authoritative) {
        setPresentedEvidenceIds(authoritative.presentedEvidenceIds || []);
        setDiscoveredEvidenceIds(authoritative.discoveredEvidenceIds || []);
        setDiscoveredClues(authoritative.discoveredClues || []);
      }
      setPatience(nextPatience);
      setSuspicion(nextSuspicion);
      setEmotionalState(String(response.emotionalState || 'Watchful').slice(0, 32));
      setHistory(prev => [...prev, {
        speaker: 'suspect',
        text: response.dialogue,
        action: response.action,
        clue: response.clueDisclosed || null
      }]);

      if (response.clueDisclosed) {
        setDiscoveredClues(prev => prev.includes(response.clueDisclosed) ? prev : [...prev, response.clueDisclosed]);
      }
      if (Array.isArray(response.suggestedChoices)) {
        setSuggestedChoices(response.suggestedChoices.slice(0, 3).map(String));
      }

      if (response.isConfessed || authoritative?.status === 'completed') {
        setGameState('success');
      } else if (authoritative?.status === 'abandoned' || nextPatience <= 0 || nextSuspicion >= 100) {
        setGameState('fail');
        setHistory(prev => [...prev, {
          speaker: 'narrator',
          text: nextPatience <= 0
            ? `${currentCase.suspectName} stands, buttons their jacket, and ends the conversation.`
            : `${currentCase.suspectName} signals the guards. Your window of opportunity has closed.`
        }]);
      }
      if (response.isConfessed || nextPatience <= 0 || nextSuspicion >= 100) {
        liveModeRef.current = false;
        setIsLiveMode(false);
      }
      void speechPromise;
    } catch (err) {
      if (err.name !== 'AbortError') {
        setError(err.message);
        setHistory(prev => [...prev, {
          speaker: 'narrator',
          text: 'The connection to the interrogation desk failed. Your turn has been preserved; try again.'
        }]);
      }
      if (liveModeRef.current) startLiveListeningRef.current?.();
    } finally {
      setIsLoading(false);
    }
  };

  handleDetectiveTurnRef.current = handleDetectiveTurn;

  const persistCurrentCase = () => {
    const snapshot = { id: currentCase.id, title: currentCase.title, suspectName: currentCase.suspectName, currentCase, gameState, patience, suspicion, emotionalState, history, suggestedChoices, evidenceList, discoveredClues, discoveredEvidenceIds, presentedEvidenceIds, caseStatus, detectiveGender, updatedAt: new Date().toISOString() };
    upsertArchive(snapshot);
    setArchiveItems(loadArchive());
  };

  const resumeArchivedCase = (item) => {
    setCurrentCase(item.currentCase);
    setDetectiveGender(item.detectiveGender || 'male');
    setVoiceLanguage(item.voiceLanguage && !['auto', 'bn-BD'].includes(item.voiceLanguage) ? item.voiceLanguage : 'auto');
    setGameState(item.gameState || 'playing');
    setPatience(item.patience ?? 85);
    setSuspicion(item.suspicion ?? 15);
    setEmotionalState(item.emotionalState || 'Watchful');
    setHistory(item.history || []);
    setSuggestedChoices(item.suggestedChoices || INITIAL_CHOICES);
    setEvidenceList(item.evidenceList || item.currentCase.evidence || []);
    setDiscoveredClues(item.discoveredClues || []);
    setDiscoveredEvidenceIds(item.discoveredEvidenceIds || []);
    setPresentedEvidenceIds(item.presentedEvidenceIds || []);
    setCaseStatus(item.caseStatus || 'active');
    setSelectedEvidence(null);
    setIsArchiveOpen(false);
    setError('');
  };

  const finishCurrentCase = () => {
    setCaseStatus('closed');
    setIsArchiveOpen(false);
  };

  const generateNewCase = async () => {
    persistCurrentCase();
    setIsGeneratingCase(true);
    setError('');
    try {
      const result = await apiRequest('/api/cases/generate', { excludeCaseId: currentCase.id });
      if (result.sessionId) {
        setSessionId(result.sessionId);
        localStorage.setItem('bln_game_session_id', result.sessionId);
      }
      applyCase(result.case);
      speakText(result.case.initialResponse);
    } catch (err) {
      setError(err.message);
    } finally {
      setIsGeneratingCase(false);
    }
  };

  const resetGame = () => {
    setCaseStatus('active');
    setGameState('playing');
    setPatience(85);
    setSuspicion(15);
    setEmotionalState('Smug');
    setDiscoveredClues([]);
    setDiscoveredEvidenceIds(evidenceList.slice(0, 2).map(item => item.id));
    setEvidenceList(prev => prev.map((item, index) => ({ ...item, discovered: index < 2 })));
    setPresentedEvidenceIds([]);
    setSelectedEvidence(null);
    setHistory([
      { speaker: 'narrator', text: currentCase.initialDialogue },
      { speaker: 'suspect', text: currentCase.initialResponse, action: 'Studies the evidence in silence.' }
    ]);
  };

  const requestEmailSignIn = async (event) => {
    event.preventDefault();
    setAuthLoading(true);
    setAuthNotice('');
    try {
      const response = await fetch('/api/auth/email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: authEmail })
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || 'Could not send a sign-in link.');
      setAuthNotice(data.message || 'Check your inbox for the secure sign-in link.');
    } catch (err) {
      setAuthNotice(err.message || 'Could not send a sign-in link.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = async () => {
    if (logoutLoading) return;
    setLogoutLoading(true);
    stopVoiceInput();
    stopAudio();
    liveModeRef.current = false;
    setIsLiveMode(false);
    requestRef.current?.abort();
    const token = localStorage.getItem('bln_supabase_access_token');
    try {
      if (token) {
        const response = await fetch('/api/auth/logout', { method: 'POST', headers: { Authorization: 'Bearer ' + token } });
        if (!response.ok) throw new Error('The secure session could not be revoked. Please try again.');
      }
      localStorage.removeItem('bln_supabase_access_token');
      localStorage.removeItem('bln_supabase_refresh_token');
      setAuthNotice('You have securely signed out. Your saved case remains linked to this account.');
      setAuthRequired(true);
    } catch (err) {
      setError(err.message || 'Could not sign out securely. Please try again.');
    } finally {
      setLogoutLoading(false);
    }
  };

  return (
    <main className="app-shell">
      {authRequired && <div className="overlay auth-overlay">
        <section className="modal auth-modal" role="dialog" aria-modal="true" aria-labelledby="auth-title">
          <div className="drawer-head"><h2 id="auth-title">SECURE PLAYER SIGN-IN</h2></div>
          <p>Enter your email to receive a one-time sign-in link. Your investigation will be saved to your secure cloud session.</p>
          <form onSubmit={requestEmailSignIn}>
            <label htmlFor="auth-email">EMAIL ADDRESS</label>
            <input id="auth-email" className="auth-email-input" type="email" autoComplete="email" required value={authEmail} onChange={event => setAuthEmail(event.target.value)} placeholder="you@example.com" />
            <button className="gold-button" type="submit" disabled={authLoading}>{authLoading ? 'Sending…' : 'Send secure sign-in link'}</button>
          </form>
          {authNotice && <p className="auth-notice" role="status">{authNotice}</p>}
          <p className="muted">Use the same browser after opening the email link. No password is required.</p>
        </section>
      </div>}
      <div className="noise" />
      <section className="game-panel">
        <header className="topbar">
          <div className="brand">
            <button className="brand-icon" type="button" title="Search previous cases and conversations" aria-label="Open case search" onClick={() => { setArchiveItems(loadArchive()); setIsArchiveOpen(true); }}><Search size={18} /></button>
            <div>
              <div className="brand-kicker">BLACK LOTUS <span>· NOIR INVESTIGATIONS</span></div>
              <h1>{currentCase.title}</h1>
              <p>CASE FILE <strong>{currentCase.id}</strong> <span className="brand-separator">/</span> SUSPECT <strong>{currentCase.suspectName}</strong></p>
            </div>
          </div>
          <div className="meters">
            <Meter label="Patience" value={patience} tone="green" />
            <Meter label="Suspicion" value={suspicion} tone="blue" />
            <label className="voice-role-control" title="Suspect voice gender">SUSPECT <select value={currentCase.suspectGender || 'male'} onChange={event => setCurrentCase(previous => ({ ...previous, suspectGender: event.target.value }))}><option value="male">Male</option><option value="female">Female</option></select></label>
            <label className="voice-role-control" title="Detective voice gender">DETECTIVE <select value={detectiveGender} onChange={event => setDetectiveGender(event.target.value)}><option value="male">Male</option><option value="female">Female</option></select></label>
            <label className="voice-role-control" title="Voice language">LANGUAGE <select value={voiceLanguage} onChange={event => setVoiceLanguage(event.target.value)}>{VOICE_LANGUAGES.map(([name, code]) => <option key={code} value={code}>{name}</option>)}</select></label>
            <button className="icon-button" title={audioEnabled ? 'Mute voice' : 'Enable voice'} onClick={() => { setAudioEnabled(v => !v); if (audioEnabled) stopAudio(); }}>
              {audioEnabled ? <Volume2 size={17} /> : <VolumeX size={17} />}
            </button>
            <button className="icon-button" title="Case notebook" onClick={() => setIsNotebookOpen(true)}><BookOpen size={17} /></button>
            
            <button className="gold-button small" onClick={() => setIsGeneratorOpen(true)}><Sparkles size={15} /> New Case</button>
            {!authRequired && <button className="icon-button logout-button" type="button" title="Securely sign out" aria-label="Securely sign out" onClick={handleLogout} disabled={logoutLoading}><LogOut size={16} /> <span>{logoutLoading ? "Signing out…" : "Sign out"}</span></button>}
          </div>
        </header>

        <div className="portrait">
          <div className="portrait-grain" />
          <div className="portrait-light" />
          <div className="portrait-glow" />
          <div className="portrait-stamp">PERSON OF INTEREST <span>NO. 014</span></div>
          <div className="character-portrait" role="img" aria-label={`Cinematic portrait of ${currentCase.suspectName}`}>
            <div className="portrait-halo" />
            <svg viewBox="0 0 240 190" aria-hidden="true" className="character-art">
              <defs>
                <linearGradient id="coat" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#665039"/><stop offset=".48" stopColor="#211b16"/><stop offset="1" stopColor="#090909"/></linearGradient>
                <linearGradient id="skin" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#d0ad7e"/><stop offset="1" stopColor="#72563d"/></linearGradient>
                <linearGradient id="hat" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#51402e"/><stop offset="1" stopColor="#100e0c"/></linearGradient>
                <filter id="portraitShadow"><feGaussianBlur stdDeviation="5"/></filter>
              </defs>
              <ellipse cx="120" cy="177" rx="82" ry="12" fill="#000" opacity=".65" filter="url(#portraitShadow)"/>
              <path d="M43 190 Q48 133 83 121 L104 111 137 111 160 122 Q195 137 201 190Z" fill="url(#coat)" stroke="#92734b" strokeOpacity=".5"/>
              <path d="M91 115 L119 151 148 115 137 108 103 108Z" fill="#d6c2a0"/>
              <path d="M108 119 L120 151 133 119 126 112 115 112Z" fill="#21170f"/>
              <path d="M95 58 Q95 25 122 25 Q151 27 151 62 L147 99 Q139 119 120 122 Q99 117 92 96Z" fill="url(#skin)"/>
              <path d="M90 66 Q87 37 106 25 Q135 11 154 35 L164 60 143 52 130 43 111 54Z" fill="#191512"/>
              <path d="M88 55 Q116 43 156 54 L175 63 Q139 72 87 65Z" fill="url(#hat)" stroke="#8d6b3e" strokeWidth="2"/>
              <path d="M100 78 Q108 72 116 78 M130 78 Q138 72 146 78" fill="none" stroke="#35271c" strokeWidth="3" strokeLinecap="round"/>
              <path d="M119 79 L114 94 123 96" fill="none" stroke="#76573b" strokeWidth="2" strokeLinecap="round"/>
              <path d="M108 105 Q121 111 136 103" fill="none" stroke="#4b3024" strokeWidth="2.5" strokeLinecap="round"/>
              <path d="M92 85 Q104 92 113 88 M132 88 Q145 92 153 83" fill="none" stroke="#d6b78a" strokeOpacity=".6" strokeWidth="2"/>
              <path d="M66 143 L91 128 106 190 48 190Z" fill="#30251b"/>
              <path d="M174 143 L149 128 135 190 193 190Z" fill="#15120f"/>
              <path d="M113 151 L120 164 128 151" fill="none" stroke="#b18a54" strokeWidth="2"/>
              <circle cx="120" cy="139" r="3" fill="#d4a45c"/>
            </svg>
            <span className="portrait-vignette" />
          </div>
          <div className="portrait-caption">
            <strong>{currentCase.suspectName}</strong>
            <span>{currentCase.suspectTitle || 'Person of interest'}</span>
          </div>
          <div className="mood">● MOOD <b>{emotionalState}</b>{isSpeaking && <span className="speaking"> · VOICE ACTIVE</span>}</div>
        </div>
        <div className="case-strip">
          <div><span>LOCATION / YEAR</span><strong>{currentCase.setting}</strong></div>
          <div className="case-progress"><span>CASE EVIDENCE</span><strong>{discoveredEvidenceIds.length} <i>/</i> {evidenceList.length} DISCOVERED</strong><div className="progress-track"><i style={{ width: `${evidenceList.length ? (discoveredEvidenceIds.length / evidenceList.length) * 100 : 0}%` }} /></div></div>
          <div className="workspace-actions">
            <button className="case-file-link" onClick={() => setIsConversationOpen(true)}><MessageSquare size={14} /> CONVERSATIONS</button>
            <button className="case-file-link" onClick={() => setIsSuggestionsOpen(true)}><Lightbulb size={14} /> AI SUGGESTIONS</button>
            <button className="case-file-link" onClick={() => setIsNotebookOpen(true)}><BookOpen size={14} /> OPEN DOSSIER</button>
          </div>
        </div>

        <div className="conversation">
          {history.map((entry, index) => (
            <div key={index} className={`message-row ${entry.speaker === 'detective' ? 'right' : entry.speaker === 'narrator' ? 'narrator' : ''}`}>
              <article className={`message ${entry.speaker}`}>
                {entry.speaker !== 'narrator' && <div className="speaker">{entry.speaker === 'detective' ? <><span>YOU · DETECTIVE</span><button className="message-voice" type="button" title="Play detective voice" aria-label="Play detective voice" onClick={() => speakText(entry.text, detectiveGender, 'detective', true)}><Volume2 size={13} /></button></> : <><span>{currentCase.suspectName}</span><button className="message-voice" type="button" title="Play suspect voice" aria-label={`Play ${currentCase.suspectName} voice`} onClick={() => speakText(entry.text, currentCase.suspectGender || 'male', 'suspect', true)}><Volume2 size={13} /></button></>}</div>}
                {entry.action && <div className="action"><Flame size={13} /> {entry.action}</div>}
                <p>{entry.text}</p>
                {entry.clue && <div className="clue"><Sparkles size={14} /> <span><b>CLUE DISCOVERED</b><br />{entry.clue}</span></div>}
              </article>
            </div>
          ))}
          {isLoading && <div className="thinking"><RefreshCw className="spin" size={15} /> {currentCase.suspectName} is considering a response…</div>}
          <div ref={messagesEndRef} />
        </div>

        <footer className="controls">
          {error && <div className="error-banner">{error}<button onClick={() => setError('')}><X size={14} /></button></div>}
          {selectedEvidence && <div className="selected-evidence"><FileText size={14} /> Presenting: <b>{selectedEvidence.name}</b><button onClick={() => setSelectedEvidence(null)}><X size={14} /></button></div>}
          {gameState === 'playing' ? (
            <form className="composer" onSubmit={event => { event.preventDefault(); handleDetectiveTurn(customInput); }}>
              <button className={`gold-button ${isLiveMode ? 'live-active' : ''}`} type="button" onClick={toggleLiveMode} disabled={isLoading && !isLiveMode} aria-pressed={isLiveMode} title={isLiveMode ? 'Stop hands-free conversation' : 'Start hands-free conversation'}>
                {isLiveMode ? <MicOff size={15} /> : <Mic size={15} />} {isLiveMode ? 'LIVE ON · STOP' : 'LIVE TALK'}
              </button>
              <input value={customInput} onChange={event => setCustomInput(event.target.value)} disabled={isLoading || isLiveMode} placeholder={isLiveMode ? 'Listening… speak to question the suspect' : selectedEvidence ? 'Question the suspect about this evidence…' : 'Type your question or statement…'} />
              <button
                className="icon-button"
                type="button"
                title={isListening ? 'Stop voice input' : 'Speak your question'}
                aria-label={isListening ? 'Stop voice input' : 'Speak your question'}
                onClick={() => startVoiceInput(false)}
                disabled={isLoading || isLiveMode}
              >{isListening && !isLiveMode ? <MicOff size={17} /> : <Mic size={17} />}</button>
              {!isLiveMode && <button className="gold-button" type="submit" disabled={isLoading || !customInput.trim()}><Send size={15} /> Ask</button>}
            {audioConsentAccepted && <button className="case-file-link" type="button" onClick={() => { stopVoiceInput(); stopAudio(); liveModeRef.current = false; setIsLiveMode(false); audioConsentRef.current = false; localStorage.removeItem('bln_audio_consent_v1'); setAudioConsentAccepted(false); }}>REVOKE MICROPHONE CONSENT</button>}
            </form>
          ) : (
            <section className={`case-completion ${gameState}`} aria-live="polite">
              <div className="completion-eyebrow">{caseStatus === 'closed' ? 'CASE FINISHED · ARCHIVED' : gameState === 'success' ? 'CONFESSION SECURED · CASE STILL OPEN' : 'INTERROGATION ENDED · CASE STILL OPEN'}</div>
              <div className="completion-heading">
                <span className="completion-seal">{gameState === 'success' ? <CheckCircle2 size={25} /> : <ShieldAlert size={25} />}</span>
                <div><h2>{gameState === 'success' ? 'CONFESSION SECURED' : 'THE TRAIL GOES COLD'}</h2><p>{gameState === 'success' ? `${currentCase.suspectName} finally gave up the truth.` : 'The suspect has shut down the interrogation. Review the file and try a different line of questioning.'}</p></div>
              </div>
              <div className="completion-stats">
                <div><strong>{discoveredEvidenceIds.length}/{evidenceList.length}</strong><span>Evidence found</span></div>
                <div><strong>{presentedEvidenceIds.length}</strong><span>Items presented</span></div>
                <div><strong>{discoveredClues.length}</strong><span>Clues uncovered</span></div>
              </div>
              <div className="completion-verdict"><span>FINAL DOSSIER</span><p>{gameState === 'success' ? currentCase.secretTruth : `The case concerning ${currentCase.suspectName} remains unresolved. Your collected evidence is preserved in this browser session.`}</p></div>
              <div className="completion-actions">
                <button className="case-file-link" onClick={() => setIsNotebookOpen(true)}><BookOpen size={14} /> REVIEW EVIDENCE</button>
                {caseStatus !== 'closed' && <button className="gold-button" onClick={finishCurrentCase}><CheckCircle2 size={14} /> FINISH CASE</button>}
                <button className="case-file-link" onClick={resetGame}><RefreshCw size={14} /> REPLAY CASE</button>
              </div>
            </section>
          )}
        </footer>
      </section>

      {showAudioConsent && <div className="overlay" role="dialog" aria-modal="true" aria-labelledby="audio-consent-title">
        <section className="modal" onClick={event => event.stopPropagation()}>
          <div className="drawer-head"><h2 id="audio-consent-title"><Mic size={18} /> MICROPHONE & AI PROCESSING</h2><button onClick={() => { setShowAudioConsent(false); if (pendingHandsFreeRef.current) { liveModeRef.current = false; setIsLiveMode(false); } pendingHandsFreeRef.current = false; }} aria-label="Close"><X /></button></div>
          <p>When you use the microphone, NOIR captures a short clip (up to 10 seconds). {voiceLanguage === 'auto' ? 'In Auto language mode, the clip is sent securely to the NOIR server and Google Gemini to transcribe your speech and detect whether you spoke Bangla or English.' : `With ${voiceLanguage} selected, your browser’s speech-recognition provider processes the audio in that language.`} The transcript is then used for the interrogation response. The app does not intentionally save the raw audio recording.</p>
          <p className="muted">Google's processing and retention are governed by Google's terms and privacy policy. Do not speak passwords, payment details, government IDs, or other sensitive information. You can continue using text input without microphone access.</p>
          <div className="completion-actions">
            <button className="case-file-link" onClick={() => { setShowAudioConsent(false); if (pendingHandsFreeRef.current) { liveModeRef.current = false; setIsLiveMode(false); } pendingHandsFreeRef.current = false; }}>Cancel</button>
            <button className="gold-button" onClick={() => { audioConsentRef.current = true; localStorage.setItem('bln_audio_consent_v1', 'accepted'); setAudioConsentAccepted(true); setShowAudioConsent(false); const handsFree = pendingHandsFreeRef.current; pendingHandsFreeRef.current = false; startVoiceInput(handsFree); }}>I agree — enable microphone</button>
          </div>
        </section>
      </div>}

      {isConversationOpen && <div className="overlay" onClick={() => setIsConversationOpen(false)}>
        <aside className="drawer conversation-drawer" onClick={event => event.stopPropagation()}>
          <div className="drawer-head"><h2><MessageSquare size={18} /> CONVERSATION RECORD</h2><button onClick={() => setIsConversationOpen(false)}><X /></button></div>
          <p className="muted">Complete transcript · {history.length} entries · {currentCase.suspectName}</p>
          <div className="transcript-actions">
            <button className="case-file-link" onClick={() => navigator.clipboard?.writeText(history.map(row => `${row.speaker.toUpperCase()}: ${row.text}`).join('\n\n'))}><Copy size={13} /> COPY FULL TRANSCRIPT</button>
            <button className="case-file-link" onClick={() => { const text = history.map(row => `${row.speaker.toUpperCase()}: ${row.text}`).join('\n\n'); const blob = new Blob([text], { type: 'text/plain;charset=utf-8' }); const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = `${currentCase.id}-transcript.txt`; a.click(); URL.revokeObjectURL(url); }}><Download size={13} /> EXPORT .TXT</button>
          </div>
          <div className="transcript-list">
            {history.map((entry, index) => <article className={`transcript-entry ${entry.speaker}`} key={index}>
              <div className="transcript-entry-head"><b>{entry.speaker === 'detective' ? 'DETECTIVE' : entry.speaker === 'suspect' ? currentCase.suspectName : 'CASE NARRATOR'}</b><button title="Copy this entry" onClick={() => navigator.clipboard?.writeText(entry.text)}><Copy size={12} /></button></div>
              <p>{entry.text}</p>
              {entry.clue && <small>CLUE: {entry.clue}</small>}
            </article>)}
          </div>
        </aside>
      </div>}

      {isSuggestionsOpen && <div className="overlay" onClick={() => setIsSuggestionsOpen(false)}>
        <aside className="drawer suggestions-drawer" onClick={event => event.stopPropagation()}>
          <div className="drawer-head"><h2><Lightbulb size={18} /> INVESTIGATIVE SUGGESTIONS</h2><button onClick={() => setIsSuggestionsOpen(false)}><X /></button></div>
          <p className="muted">Contextual prompts based on the current case. Choose one to send it to the suspect.</p>
          <div className="suggestion-list">
            {suggestedChoices.map((choice, index) => <button key={index} className="suggestion-card" onClick={() => { setIsSuggestionsOpen(false); handleDetectiveTurn(choice); }}><span>LEAD 0{index + 1}</span><p>{choice}</p><small>USE THIS QUESTION <ChevronRight size={12} /></small></button>)}
          </div>
          <p className="suggestion-note">Suggestions are prompts—not evidence or conclusions. Verify every lead against the dossier.</p>
        </aside>
      </div>}

      {isArchiveOpen && <div className="overlay" onClick={() => setIsArchiveOpen(false)}>
        <aside className="drawer archive-drawer" onClick={event => event.stopPropagation()}>
          <div className="drawer-head"><h2><Archive size={18} /> CASE ARCHIVE</h2><button onClick={() => setIsArchiveOpen(false)}><X /></button></div>
          <p className="muted">Saved on this browser · Up to 40 case files</p>
          <div className="archive-filters">{[['all','All cases'],['active','Active'],['closed','Completed']].map(([key,label]) => <button key={key} className={archiveFilter === key ? 'active' : ''} onClick={() => setArchiveFilter(key)}>{label}</button>)}</div>
          <div className="archive-list">
            {archiveItems.filter(item => archiveFilter === 'all' || (archiveFilter === 'closed' ? item.caseStatus === 'closed' : item.caseStatus !== 'closed')).map(item => {
              const closed = item.caseStatus === 'closed';
              const ended = item.gameState === 'fail';
              const finished = item.gameState === 'success';
              const label = closed ? 'CASE FINISHED' : ended ? 'INTERROGATION ENDED · OPEN' : finished ? 'CONFESSION · OPEN' : 'ACTIVE INVESTIGATION';
              return <article className="archive-card" key={item.id}>
                <div className="archive-card-top"><span>{label}</span><small><Clock size={11} /> {item.updatedAt ? new Date(item.updatedAt).toLocaleString() : 'Saved'}</small></div>
                <h3>{item.title || 'Untitled case'}</h3><p>Suspect: <b>{item.suspectName || 'Unknown'}</b></p>
                <p className="archive-preview">{(item.history || []).filter(row => row.speaker === 'detective').slice(-1)[0]?.text || 'No questions recorded yet.'}</p>
                <div className="archive-card-actions"><button className="gold-button small" onClick={() => resumeArchivedCase(item)}><RotateCcw size={13} /> RESUME</button>{!closed && item.gameState !== 'playing' && <button className="case-file-link" onClick={() => { resumeArchivedCase(item); setCaseStatus('closed'); }}>FINISH FILE</button>}</div>
              </article>;
            })}
            {!archiveItems.length && <p className="muted">No saved cases yet. Your current investigation will appear here automatically.</p>}
            {archiveItems.length > 0 && !archiveItems.some(item => archiveFilter === 'all' || (archiveFilter === 'closed' ? item.caseStatus === 'closed' : item.caseStatus !== 'closed')) && <p className="muted">No cases in this section yet.</p>}
          </div>
        </aside>
      </div>}

      <footer className="creator-credit" aria-label="Creator credits">
        <span className="creator-mark">BL</span>
        <span className="creator-copy">A NOIR EXPERIENCE BY <strong>TONMOY</strong><small>Created &amp; architected by Md Tanvir Ahammed Tonmoy · AI-assisted development</small><small>When cloud sessions are enabled, anonymous sessions store game progress for up to 7 days; the local archive stays in this browser. When microphone mode is used, up to 10 seconds of raw audio is sent to Google Gemini for transcription; transcripts and dialogue may also be processed by AI services. Do not enter sensitive personal information.</small><small><a href="https://github.com/tanvirsparklegifts/black-lotus-noir/blob/main/docs/PRIVACY.md" target="_blank" rel="noreferrer">Privacy notice (draft)</a> · <a href="https://github.com/tanvirsparklegifts/black-lotus-noir/blob/main/docs/TERMS.md" target="_blank" rel="noreferrer">Terms (draft)</a></small></span>
      </footer>

      {isNotebookOpen && <div className="overlay" onClick={() => setIsNotebookOpen(false)}>
        <aside className="drawer" onClick={event => event.stopPropagation()}>
          <div className="drawer-head"><h2><BookOpen size={18} /> CASE FILE</h2><button onClick={() => setIsNotebookOpen(false)}><X /></button></div>
          <div className="dossier"><b>BACKGROUND DOSSIER</b><p>{currentCase.background}</p></div>
          <div className="board-heading"><div><span>FIELD INVESTIGATION</span><h3>EVIDENCE DOSSIER</h3></div><div className="board-count">{discoveredEvidenceIds.length} / {evidenceList.length}<small>RECOVERED</small></div></div>
          <div className="evidence-filters">{[['all','All files'],['documents','Documents'],['photos','Photos'],['forensics','Forensics'],['witness','Witness'],['other','Other']].map(([key,label]) => <button key={key} className={evidenceFilter === key ? 'active' : ''} onClick={() => setEvidenceFilter(key)}>{label}</button>)}</div>
          <div className="evidence-board">
            {evidenceList.map((item, index) => {
              const isDiscovered = discoveredEvidenceIds.includes(item.id);
              const isPresented = presentedEvidenceIds.includes(item.id);
              const evidenceType = /photo|photograph|picture|portrait|image/i.test(item.name) ? 'photos' : /forensic|fingerprint|dna|chemical|lab|residue|ballistic/i.test(item.name + ' ' + item.description) ? 'forensics' : /witness|statement|testimony|interview/i.test(item.name) ? 'witness' : /receipt|letter|note|ledger|manifest|document|report|file/i.test(item.name) ? 'documents' : 'other';
              if (evidenceFilter !== 'all' && evidenceType !== evidenceFilter) return null;
              const EvidenceIcon = /photo|photograph|picture|portrait/i.test(item.name) ? Search : /receipt|letter|note|ledger|manifest|document/i.test(item.name) ? FileText : /key|weapon|bullet|shell|metal|case/i.test(item.name) ? ShieldAlert : Flame;
              return <article className={`evidence-card ${isDiscovered ? 'found' : 'locked'} ${isPresented ? 'presented' : ''}`} key={item.id}>
                <div className="evidence-card-top"><span className="evidence-index">E-{String(index + 1).padStart(2,'0')}</span><span className="evidence-status">{!isDiscovered ? 'SEALED' : isPresented ? 'PRESENTED' : 'RECOVERED'}</span></div>
                <div className="evidence-art"><EvidenceIcon size={25} /><span className="evidence-art-stamp">{isDiscovered ? 'EXHIBIT' : 'REDACTED'}</span></div>
                <b>{isDiscovered ? item.name : 'Undisclosed evidence'}</b>
                <p>{isDiscovered ? item.description : 'Evidence sealed. Uncover the lead during interrogation.'}</p>
                {isDiscovered && <div className="evidence-card-actions"><button onClick={() => { setSelectedEvidence(item); setIsNotebookOpen(false); }} disabled={isPresented}>{isPresented ? 'Already presented' : 'Present to suspect'}</button><button className="translate-evidence" onClick={() => window.open(`https://translate.google.com/?sl=auto&tl=bn&text=${encodeURIComponent(item.name + '. ' + item.description)}&op=translate`, '_blank', 'noopener,noreferrer')}><Languages size={12} /> Translate</button></div>}
              </article>;
            })}
          </div>
          <div className="board-legend"><span><i className="legend-found" /> Recovered</span><span><i className="legend-presented" /> Presented</span><span><i className="legend-locked" /> Sealed</span></div>
          <h3 className="discovery-heading">INTERROGATION DISCOVERIES</h3>
          {discoveredClues.length ? discoveredClues.map((clue, i) => <p className="discovered" key={i}>✦ {clue}</p>) : <p className="muted">No secret clues disclosed yet.</p>}
        </aside>
      </div>}

      {isGeneratorOpen && <div className="overlay" onClick={() => setIsGeneratorOpen(false)}>
        <section className="modal" onClick={event => event.stopPropagation()}>
          <div className="drawer-head"><h2><Sparkles size={18} /> NEW NOIR CASE</h2><button onClick={() => setIsGeneratorOpen(false)}><X /></button></div>
          <p>Generate a new 1940s noir mystery with a suspect, hidden truth, opening scene, and evidence file.</p>
          <p className="muted">AI provider credentials remain on the server. If no provider key is configured, the game uses a deterministic demo case.</p>
          <button className="gold-button" disabled={isGeneratingCase} onClick={generateNewCase}>{isGeneratingCase ? <RefreshCw className="spin" /> : <Sparkles size={15} />} {isGeneratingCase ? 'Generating…' : 'Generate Case'}</button>
        </section>
      </div>}
    </main>
  );
}

function Meter({ label, value, tone }) {
  return <div className="meter"><span>{label}</span><div className="meter-track"><i className={`${tone} ${value < 30 && tone === 'green' || value > 70 && tone === 'blue' ? 'danger' : ''}`} style={{ width: `${value}%` }} /></div><b>{value}</b></div>;
}