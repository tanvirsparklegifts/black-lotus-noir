import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeEvidence, normalizeEvidenceIds, resolveClueDisclosure, canConfess } from './game-engine.js';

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
