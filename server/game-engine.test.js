import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeEvidence, normalizeEvidenceIds, normalizeGeneratedEvidence, resolveClueDisclosure, canConfess } from './game-engine.js';

test('evidence inventory starts with only the first two items discoverable', () => {
  const evidence = normalizeEvidence([
    { id: 'a', name: 'A', discovered: false },
    { id: 'b', name: 'B', discovered: false },
    { id: 'c', name: 'C', discovered: true }
  ]);
  assert.deepEqual(evidence.map(x => x.discovered), [true, true, false]);
});

test('evidence normalization bounds fields and creates unique safe identifiers', () => {
  const evidence = normalizeEvidence([
    { id: 'same', name: ' First ', description: ' clue ' },
    { id: 'same', name: 'Second' },
    { id: 'bad id', name: 'Third' },
    { id: {}, name: 42 }
  ]);
  assert.equal(new Set(evidence.map(x => x.id)).size, 4);
  assert.match(evidence[2].id, /^ev-3/);
  assert.equal(evidence[0].name, 'First');
  assert.equal(evidence[0].description, 'clue');
  assert.equal(evidence[3].name, 'Evidence 4');
});

test('client state identifiers are restricted to known unique evidence IDs', () => {
  const evidence = normalizeEvidence([{ id: 'a', name: 'A' }, { id: 'b', name: 'B' }]);
  assert.deepEqual(normalizeEvidenceIds(['a', 'unknown', 'a', 7, 'b'], evidence), ['a', 'b']);
  assert.deepEqual(normalizeEvidenceIds('a', evidence), []);
});

test('only exact undiscovered evidence can be unlocked after evidence is presented', () => {
  const evidence = normalizeEvidence([{id:'a',name:'Ledger'},{id:'b',name:'Key'},{id:'c',name:'Dockworker Statement'}]);
  assert.equal(resolveClueDisclosure('Dockworker Statement', evidence, ['a','b'], []), null);
  assert.equal(resolveClueDisclosure('Dockworker Statement', evidence, ['a','b'], ['a']).id, 'c');
  assert.equal(resolveClueDisclosure('secret unrelated clue', evidence, ['a','b'], ['a']), null);
});

test('confession is rejected until core evidence set is discovered', () => {
  const evidence = normalizeEvidence([{id:'a',name:'A'},{id:'b',name:'B'},{id:'c',name:'C'}]);
  assert.equal(canConfess(true, evidence, ['a'], null), false);
  assert.equal(canConfess(true, evidence, ['a','b'], null), false);
  assert.equal(canConfess(true, evidence, ['a','b'], 'c'), true);
});

test('offline case selection rotates away from the active case', async () => {
  const { selectFallbackCase } = await import('./game-engine.js');
  const cases = [{ id: 'case-a' }, { id: 'case-b' }];
  assert.equal(selectFallbackCase(cases, 'case-a').id, 'case-b');
  assert.equal(selectFallbackCase(cases, 'unknown').id, 'case-a');
  assert.equal(selectFallbackCase([], 'case-a'), null);
});


test('AI-generated evidence receives unique safe IDs and a valid discovery order', () => {
  const evidence = normalizeGeneratedEvidence([
    { id: 'duplicate id!', name: 'Ledger', description: 'Original cargo ledger.' },
    { id: 'duplicate id!', name: 'Key', description: 'A key from the office.' },
    { id: 'third', name: 'Letter', description: 'A signed letter.' }
  ], []);
  assert.equal(evidence.length, 3);
  assert.equal(new Set(evidence.map(item => item.id)).size, 3);
  assert.ok(evidence.every(item => /^[a-zA-Z0-9_-]{1,48}$/.test(item.id)));
  assert.deepEqual(evidence.map(item => item.discovered), [true, true, false]);
});

test('invalid AI-generated evidence falls back to the known three-item case inventory', () => {
  const fallback = [
    { id: 'fallback-a', name: 'Fallback A', description: 'First clue.' },
    { id: 'fallback-b', name: 'Fallback B', description: 'Second clue.' },
    { id: 'fallback-c', name: 'Fallback C', description: 'Third clue.' }
  ];
  const evidence = normalizeGeneratedEvidence([
    { id: 'only-one', name: 'Incomplete', description: '' }
  ], fallback);
  assert.deepEqual(evidence.map(item => item.name), ['Fallback A', 'Fallback B', 'Fallback C']);
  assert.deepEqual(evidence.map(item => item.discovered), [true, true, false]);
});
