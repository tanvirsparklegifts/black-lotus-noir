import test from 'node:test';
import assert from 'node:assert/strict';
import { loadGame, saveGame, clearGame, SAVE_KEY } from './persistence.js';

function memoryStorage() {
  const values = new Map();
  return {
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
    removeItem: key => values.delete(key)
  };
}

test('save and restore a valid game snapshot', () => {
  const storage = memoryStorage();
  const snapshot = { currentCase: { id: 'case-1' }, history: [{ speaker: 'narrator', text: 'Rain.' }] };
  assert.equal(saveGame(snapshot, storage), true);
  assert.equal(loadGame(storage).currentCase.id, 'case-1');
  assert.equal(JSON.parse(storage.getItem(SAVE_KEY)).version, 1);
});

test('invalid or corrupt saves are ignored safely', () => {
  const storage = memoryStorage();
  storage.setItem(SAVE_KEY, '{bad json');
  assert.equal(loadGame(storage), null);
  storage.setItem(SAVE_KEY, JSON.stringify({ version: 99 }));
  assert.equal(loadGame(storage), null);
});

test('clear removes the local save', () => {
  const storage = memoryStorage();
  saveGame({ currentCase: { id: 'case-1' }, history: [] }, storage);
  assert.equal(clearGame(storage), true);
  assert.equal(loadGame(storage), null);
});
