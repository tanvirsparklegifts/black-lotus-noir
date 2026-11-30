export const SAVE_KEY = 'black-lotus-noir-save-v1';
export const ARCHIVE_KEY = 'black-lotus-noir-archive-v1';

function sanitizeSnapshot(value) {
  if (!value || typeof value !== 'object') return value;
  const safe = { ...value };
  if (safe.currentCase && typeof safe.currentCase === 'object') {
    safe.currentCase = { ...safe.currentCase };
    delete safe.currentCase.secretTruth;
    if (Array.isArray(safe.currentCase.evidence)) {
      safe.currentCase.evidence = safe.currentCase.evidence.map(item => item?.discovered === false
        ? { id: item.id, name: 'Sealed Evidence', description: 'This exhibit has not been recovered yet.', discovered: false }
        : item);
    }
  }
  if (Array.isArray(safe.evidenceList)) {
    safe.evidenceList = safe.evidenceList.map(item => item?.discovered === false
      ? { id: item.id, name: 'Sealed Evidence', description: 'This exhibit has not been recovered yet.', discovered: false }
      : item);
  }
  return safe;
}

export function loadGame(storage = globalThis.localStorage) {
  try {
    const raw = storage?.getItem(SAVE_KEY);
    if (!raw) return null;
    const value = JSON.parse(raw);
    if (value?.version !== 1 || !value?.currentCase || !Array.isArray(value.history)) return null;
    return sanitizeSnapshot(value);
  } catch {
    return null;
  }
}

export function saveGame(value, storage = globalThis.localStorage) {
  try {
    storage?.setItem(SAVE_KEY, JSON.stringify({ ...value, version: 1, savedAt: new Date().toISOString() }));
    return true;
  } catch {
    return false;
  }
}

export function clearGame(storage = globalThis.localStorage) {
  try { storage?.removeItem(SAVE_KEY); return true; } catch { return false; }
}

export function loadArchive(storage = globalThis.localStorage) {
  try { const value = JSON.parse(storage?.getItem(ARCHIVE_KEY) || '[]'); return Array.isArray(value) ? value.map(sanitizeSnapshot) : []; } catch { return []; }
}

export function saveArchive(items, storage = globalThis.localStorage) {
  try { storage?.setItem(ARCHIVE_KEY, JSON.stringify(items.slice(0, 40))); return true; } catch { return false; }
}

export function upsertArchive(item, storage = globalThis.localStorage) {
  const items = loadArchive(storage);
  const next = [item, ...items.filter(entry => entry.id !== item.id)].slice(0, 40);
  return saveArchive(next, storage);
}
