export function normalizeEvidence(evidence) {
  if (!Array.isArray(evidence)) return [];
  return evidence.slice(0, 8).map((item, index) => ({
    id: String(item?.id || `ev-${index + 1}`).slice(0, 48),
    name: String(item?.name || `Evidence ${index + 1}`).trim().slice(0, 100),
    description: String(item?.description || '').trim().slice(0, 300),
    discovered: item?.discovered === true || index < 2
  }));
}

export function resolveClueDisclosure(requestedClue, evidence, discoveredIds, presentedIds) {
  if (!requestedClue || !Array.isArray(evidence)) return null;
  if (!Array.isArray(presentedIds) || presentedIds.length === 0) return null;
  const alreadyFound = new Set(Array.isArray(discoveredIds) ? discoveredIds : []);
  const wanted = String(requestedClue).trim().toLocaleLowerCase();
  const match = evidence.find(item =>
    !alreadyFound.has(item.id) &&
    item.discovered !== true &&
    (item.id.toLocaleLowerCase() === wanted || item.name.toLocaleLowerCase() === wanted)
  );
  return match || null;
}

export function canConfess(isConfessed, evidence, discoveredIds, newlyUnlockedId) {
  if (isConfessed !== true) return false;
  const found = new Set([...(Array.isArray(discoveredIds) ? discoveredIds : []), ...(newlyUnlockedId ? [newlyUnlockedId] : [])]);
  const total = Array.isArray(evidence) ? evidence.length : 0;
  return total === 0 || found.size >= Math.min(2, total);
}
