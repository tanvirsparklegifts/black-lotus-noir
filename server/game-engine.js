export function normalizeEvidence(evidence) {
  if (!Array.isArray(evidence)) return [];
  const seen = new Set();

  return evidence.slice(0, 8).map((item, index) => {
    const candidateId = typeof item?.id === 'string' ? item.id.trim().slice(0, 48) : '';
    let id = /^[a-zA-Z0-9_-]{1,48}$/.test(candidateId) ? candidateId : `ev-${index + 1}`;
    if (seen.has(id)) {
      id = `ev-${index + 1}`;
      let suffix = 2;
      while (seen.has(id)) id = `ev-${index + 1}-${suffix++}`;
    }
    seen.add(id);

    const name = typeof item?.name === 'string' && item.name.trim()
      ? item.name.trim().slice(0, 100)
      : `Evidence ${index + 1}`;
    const description = typeof item?.description === 'string'
      ? item.description.trim().slice(0, 300)
      : '';

    // Only the opening two exhibits are initially discoverable.
    // Never trust a client-supplied discovered flag.
    return { id, name, description, discovered: index < 2 };
  });
}

export function normalizeEvidenceIds(ids, evidence, max = 8) {
  if (!Array.isArray(ids) || !Array.isArray(evidence)) return [];
  const knownIds = new Set(evidence.map(item => item.id));
  const seen = new Set();

  return ids
    .filter(id => typeof id === 'string' && knownIds.has(id) && !seen.has(id) && seen.add(id))
    .slice(0, max);
}

export function resolveClueDisclosure(requestedClue, evidence, discoveredIds, presentedIds) {
  if (typeof requestedClue !== 'string' || !requestedClue.trim() || !Array.isArray(evidence)) return null;
  if (!Array.isArray(presentedIds) || presentedIds.length === 0) return null;
  const alreadyFound = new Set(Array.isArray(discoveredIds) ? discoveredIds : []);
  const validPresentation = presentedIds.some(id => evidence.some(item => item.id === id && (item.discovered === true || alreadyFound.has(id))));
  if (!validPresentation) return null;
  const wanted = requestedClue.trim().toLocaleLowerCase();
  const match = evidence.find(item =>
    !alreadyFound.has(item.id) &&
    item.discovered !== true &&
    (item.id.toLocaleLowerCase() === wanted || item.name.toLocaleLowerCase() === wanted)
  );
  return match || null;
}

export function canConfess(isConfessed, evidence, discoveredIds, newlyUnlockedId) {
  if (isConfessed !== true) return false;
  const knownIds = new Set(Array.isArray(evidence) ? evidence.map(item => item.id) : []);
  const found = new Set([...(Array.isArray(discoveredIds) ? discoveredIds.filter(id => knownIds.has(id)) : []), ...(newlyUnlockedId && knownIds.has(newlyUnlockedId) ? [newlyUnlockedId] : [])]);
  const total = knownIds.size;
  return total === 0 || found.size >= Math.min(3, total);
}

export function selectFallbackCase(cases, excludedCaseId) {
  if (!Array.isArray(cases) || cases.length === 0) return null;
  return cases.find(item => item?.id !== excludedCaseId) || cases[0];
}


export function normalizeGeneratedEvidence(evidence, fallbackEvidence) {
  const validShape = Array.isArray(evidence)
    && evidence.length === 3
    && evidence.every(item =>
      typeof item?.name === 'string' && item.name.trim()
      && typeof item?.description === 'string' && item.description.trim()
    );
  const source = validShape ? evidence : fallbackEvidence;
  return normalizeEvidence(source).slice(0, 3);
}
