import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeEvidence, resolveClueDisclosure, canConfess } from './game-engine.js';

test('evidence inventory starts with first two items discoverable', () => {
  const evidence = normalizeEvidence([{id:'a',name:'A'},{id:'b',name:'B'},{id:'c',name:'C'}]);
  assert.deepEqual(evidence.map(x => x.discovered), [true, true, false]);
});

test('only exact undiscovered evidence can be unlocked after evidence is presented', () => {
  const evidence = normalizeEvidence([{id:'a',name:'Ledger'},{id:'b',name:'Key'},{id:'c',name:'Dockworker Statement'}]);
  assert.equal(resolveClueDisclosure('Dockworker Statement', evidence, ['a','b'], []).length, undefined);
  assert.equal(resolveClueDisclosure('Dockworker Statement', evidence, ['a','b'], ['a']).id, 'c');
  assert.equal(resolveClueDisclosure('secret unrelated clue', evidence, ['a','b'], ['a']), null);
});

test('confession is rejected until at least two evidence items are discovered', () => {
  const evidence = normalizeEvidence([{id:'a',name:'A'},{id:'b',name:'B'},{id:'c',name:'C'}]);
  assert.equal(canConfess(true, evidence, ['a'], null), false);
  assert.equal(canConfess(true, evidence, ['a','b'], null), true);
  assert.equal(canConfess(false, evidence, ['a','b'], null), false);
});
