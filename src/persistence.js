export const SAVE_KEY = 'black-lotus-noir-save-v1';

export function loadGame(storage = globalThis.localStorage) {
  try {
    const raw = storage?.getItem(SAVE_KEY);
    if (!raw) return null;
    const value = JSON.parse(raw);
    if (value?.version !== 1 || !value?.currentCase || !Array.isArray(value.history)) return null;
    return value;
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
