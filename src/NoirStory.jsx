import React, { useEffect, useRef, useState } from 'react';
import { loadGame, saveGame } from './persistence.js';
import {
  Volume2, VolumeX, Sparkles, BookOpen, FileText, Send, RefreshCw,
  CheckCircle2, User, Search, Flame, X, ChevronRight, ShieldAlert
} from 'lucide-react';

const DEFAULT_CASE = {
  id: 'case-001',
  title: 'The Black Lotus Smuggling Ring',
  suspectName: 'Julian Vance',
  suspectTitle: 'Primary Suspect & Club Proprietor',
  setting: 'The Backroom at The Velvet Viper, 1942',
  background: 'Julian Vance is suspected of smuggling rare contraband through the city harbor. A silver cigarette case with mysterious chemical residues was found near Pier 14.',
  secretTruth: 'Vance hid the smuggling manifests inside a safe behind a framed painting at Warehouse 4. He is terrified of his syndicate boss, Don Salieri.',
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

async function apiRequest(path, body, signal) {
  const response = await fetch(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || `Request failed (${response.status})`);
  return data;
}

function clamp(value, min, max) {
  const number = Number(value);
  return Number.isFinite(number) ? Math.min(max, Math.max(min, number)) : 0;
}

export default function NoirStory() {
  const savedGame = useRef(loadGame()).current;
  const [currentCase, setCurrentCase] = useState(savedGame?.currentCase || DEFAULT_CASE);
  const [gameState, setGameState] = useState(savedGame?.gameState || 'playing');
  const [patience, setPatience] = useState(savedGame?.patience ?? 85);
  const [suspicion, setSuspicion] = useState(savedGame?.suspicion ?? 15);
  const [emotionalState, setEmotionalState] = useState(savedGame?.emotionalState || 'Smug');
  const [history, setHistory] = useState(savedGame?.history || [
    { speaker: 'narrator', text: DEFAULT_CASE.initialDialogue },
    { speaker: 'suspect', text: DEFAULT_CASE.initialResponse, action: 'Takes a slow, measured puff from his pipe holder.' }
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
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [error, setError] = useState('');
  const audioRef = useRef(null);
  const audioUrlRef = useRef(null);
  const messagesEndRef = useRef(null);
  const requestRef = useRef(null);

  useEffect(() => {
    saveGame({
      currentCase, gameState, patience, suspicion, emotionalState, history,
      suggestedChoices, evidenceList, discoveredClues, discoveredEvidenceIds, presentedEvidenceIds
    });
  }, [currentCase, gameState, patience, suspicion, emotionalState, history, suggestedChoices, evidenceList, discoveredClues, discoveredEvidenceIds, presentedEvidenceIds]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [history, isLoading]);

  useEffect(() => () => {
    requestRef.current?.abort();
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.src = '';
    }
    if (audioUrlRef.current) URL.revokeObjectURL(audioUrlRef.current);
  }, []);

  const stopAudio = () => {
    if (audioRef.current) audioRef.current.pause();
    if (audioUrlRef.current) {
      URL.revokeObjectURL(audioUrlRef.current);
      audioUrlRef.current = null;
    }
    setIsSpeaking(false);
  };

  const speakText = async (text) => {
    if (!audioEnabled || !text) return;
    try {
      stopAudio();
      setIsSpeaking(true);
      const data = await apiRequest('/api/tts', { text });
      const binary = atob(data.audioBase64);
      const bytes = Uint8Array.from(binary, c => c.charCodeAt(0));
      const blob = new Blob([bytes], { type: data.mimeType === 'audio/wav' ? 'audio/wav' : (data.mimeType || 'audio/wav') });
      const url = URL.createObjectURL(blob);
      audioUrlRef.current = url;
      audioRef.current = new Audio(url);
      audioRef.current.onended = stopAudio;
      audioRef.current.onerror = stopAudio;
      await audioRef.current.play();
    } catch (err) {
      setIsSpeaking(false);
      setError(`Voice playback unavailable: ${err.message}`);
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
      id: String(newCase.id || `case-${Date.now()}`),
      evidence: safeEvidence
    };
    setCurrentCase(normalized);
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
      const result = await apiRequest('/api/interrogate', {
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
        history: updatedHistory
      }, controller.signal);

      const response = result.response;
      if (evidence) setPresentedEvidenceIds(prev => prev.includes(evidence.id) ? prev : [...prev, evidence.id]);
      if (result.newlyUnlockedEvidence?.id) {
        const unlocked = result.newlyUnlockedEvidence;
        setDiscoveredEvidenceIds(prev => prev.includes(unlocked.id) ? prev : [...prev, unlocked.id]);
        setEvidenceList(prev => prev.map(item => item.id === unlocked.id ? { ...item, discovered: true } : item));
      }
      const nextPatience = clamp(patience + clamp(response.patienceDelta, -20, 10), 0, 100);
      const nextSuspicion = clamp(suspicion + clamp(response.suspicionDelta, -10, 25), 0, 100);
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

      if (response.isConfessed) {
        setGameState('success');
      } else if (nextPatience <= 0 || nextSuspicion >= 100) {
        setGameState('fail');
        setHistory(prev => [...prev, {
          speaker: 'narrator',
          text: nextPatience <= 0
            ? 'Vance stands, buttons his jacket, and tells you the conversation is over.'
            : 'Vance signals his guards. Your window of opportunity has closed.'
        }]);
      }
      speakText(response.dialogue);
    } catch (err) {
      if (err.name !== 'AbortError') {
        setError(err.message);
        setHistory(prev => [...prev, {
          speaker: 'narrator',
          text: 'The connection to the interrogation desk failed. Your turn has been preserved; try again.'
        }]);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const generateNewCase = async () => {
    setIsGeneratingCase(true);
    setError('');
    try {
      const result = await apiRequest('/api/cases/generate', {});
      applyCase(result.case);
      speakText(result.case.initialResponse);
    } catch (err) {
      setError(err.message);
    } finally {
      setIsGeneratingCase(false);
    }
  };

  const resetGame = () => {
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
      { speaker: 'suspect', text: currentCase.initialResponse, action: 'Takes a slow, measured puff from his pipe holder.' }
    ]);
  };

  return (
    <main className="app-shell">
      <div className="noise" />
      <section className="game-panel">
        <header className="topbar">
          <div className="brand">
            <span className="brand-icon"><Search size={18} /></span>
            <div>
              <div className="brand-kicker">BLACK LOTUS <span>· NOIR INVESTIGATIONS</span></div>
              <h1>{currentCase.title}</h1>
              <p>CASE FILE <strong>{currentCase.id}</strong> <span className="brand-separator">/</span> SUSPECT <strong>{currentCase.suspectName}</strong></p>
            </div>
          </div>
          <div className="meters">
            <Meter label="Patience" value={patience} tone="green" />
            <Meter label="Suspicion" value={suspicion} tone="blue" />
            <button className="icon-button" title={audioEnabled ? 'Mute voice' : 'Enable voice'} onClick={() => { setAudioEnabled(v => !v); if (audioEnabled) stopAudio(); }}>
              {audioEnabled ? <Volume2 size={17} /> : <VolumeX size={17} />}
            </button>
            <button className="icon-button" title="Case notebook" onClick={() => setIsNotebookOpen(true)}><BookOpen size={17} /></button>
            <button className="gold-button small" onClick={() => setIsGeneratorOpen(true)}><Sparkles size={15} /> New Case</button>
          </div>
        </header>

        <div className="portrait">
          <div className="portrait-grain" />
          <div className="portrait-light" />
          <div className="portrait-glow" />
          <div className="portrait-stamp">PERSON OF INTEREST <span>NO. 014</span></div>
          <div className="avatar"><User size={70} /></div>
          <div className="portrait-caption">
            <strong>{currentCase.suspectName}</strong>
            <span>{currentCase.suspectTitle || 'Person of interest'}</span>
          </div>
          <div className="mood">● MOOD <b>{emotionalState}</b>{isSpeaking && <span className="speaking"> · VOICE ACTIVE</span>}</div>
        </div>
        <div className="case-strip">
          <div><span>LOCATION / YEAR</span><strong>{currentCase.setting}</strong></div>
          <div className="case-progress"><span>CASE EVIDENCE</span><strong>{discoveredEvidenceIds.length} <i>/</i> {evidenceList.length} DISCOVERED</strong><div className="progress-track"><i style={{ width: `${evidenceList.length ? (discoveredEvidenceIds.length / evidenceList.length) * 100 : 0}%` }} /></div></div>
          <button className="case-file-link" onClick={() => setIsNotebookOpen(true)}><BookOpen size={14} /> OPEN DOSSIER</button>
        </div>

        <div className="conversation">
          {history.map((entry, index) => (
            <div key={index} className={`message-row ${entry.speaker === 'detective' ? 'right' : entry.speaker === 'narrator' ? 'narrator' : ''}`}>
              <article className={`message ${entry.speaker}`}>
                {entry.speaker !== 'narrator' && <div className="speaker">{entry.speaker === 'detective' ? 'YOU · DETECTIVE' : currentCase.suspectName}</div>}
                {entry.action && <div className="action"><Flame size={13} /> {entry.action}</div>}
                <p>{entry.text}</p>
                {entry.clue && <div className="clue"><Sparkles size={14} /> <span><b>CLUE DISCOVERED</b><br />{entry.clue}</span></div>}
              </article>
            </div>
          ))}
          {isLoading && <div className="thinking"><RefreshCw className="spin" size={15} /> {currentCase.suspectName} is considering his response…</div>}
          <div ref={messagesEndRef} />
        </div>

        <footer className="controls">
          {error && <div className="error-banner">{error}<button onClick={() => setError('')}><X size={14} /></button></div>}
          {selectedEvidence && <div className="selected-evidence"><FileText size={14} /> Presenting: <b>{selectedEvidence.name}</b><button onClick={() => setSelectedEvidence(null)}><X size={14} /></button></div>}
          {gameState === 'playing' && !isLoading && <div className="choices">
            {suggestedChoices.map((choice, index) => <button key={index} className="choice" onClick={() => handleDetectiveTurn(choice)}><ChevronRight size={14} />{choice}</button>)}
          </div>}
          {gameState === 'playing' ? (
            <form className="composer" onSubmit={event => { event.preventDefault(); handleDetectiveTurn(customInput); }}>
              <input value={customInput} onChange={event => setCustomInput(event.target.value)} disabled={isLoading} placeholder={selectedEvidence ? 'Question the suspect about this evidence…' : 'Type your question or statement…'} />
              <button className="gold-button" type="submit" disabled={isLoading || !customInput.trim()}><Send size={15} /> Ask</button>
            </form>
          ) : (
            <div className={`ending ${gameState}`}>
              {gameState === 'success' ? <CheckCircle2 size={20} /> : <ShieldAlert size={20} />}
              <div><b>{gameState === 'success' ? 'CONFESSION ACQUIRED' : 'INTERROGATION STALLED'}</b><p>{gameState === 'success' ? 'You backed the suspect into a corner.' : 'The lead has gone cold. Reconsider your strategy.'}</p></div>
              <button onClick={resetGame}>Replay Case</button>
            </div>
          )}
        </footer>
      </section>

      <footer className="creator-credit" aria-label="Creator credits">
        <span className="creator-mark">BL</span>
        <span className="creator-copy">A NOIR EXPERIENCE BY <strong>TONMOY</strong><small>Created &amp; architected by Md Tanvir Ahammed Tonmoy · AI-assisted development</small></span>
      </footer>

      {isNotebookOpen && <div className="overlay" onClick={() => setIsNotebookOpen(false)}>
        <aside className="drawer" onClick={event => event.stopPropagation()}>
          <div className="drawer-head"><h2><BookOpen size={18} /> CASE FILE</h2><button onClick={() => setIsNotebookOpen(false)}><X /></button></div>
          <div className="dossier"><b>BACKGROUND DOSSIER</b><p>{currentCase.background}</p></div>
          <h3>AVAILABLE EVIDENCE</h3>
          {evidenceList.map(item => {
            const isDiscovered = discoveredEvidenceIds.includes(item.id);
            return <article className={`evidence ${isDiscovered ? '' : 'locked'}`} key={item.id}>
              <b>{isDiscovered ? item.name : 'Undisclosed evidence'}</b>
              <p>{isDiscovered ? item.description : 'This evidence is locked. Question the suspect and connect the known evidence to uncover it.'}</p>
              {isDiscovered && <button onClick={() => { setSelectedEvidence(item); setIsNotebookOpen(false); }}>Present evidence</button>}
            </article>;
          })}
          <h3>INTERROGATION DISCOVERIES</h3>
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