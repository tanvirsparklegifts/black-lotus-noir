export function containsBangla(text = '') {
  return /[\u0980-\u09FF]/u.test(String(text));
}

export function detectLanguage(text = '') {
  const value = String(text);
  let bangla = 0;
  let latin = 0;
  for (const char of value) {
    if (/[\u0980-\u09FF]/u.test(char)) bangla += 1;
    else if (/[A-Za-z]/.test(char)) latin += 1;
  }
  if (bangla === 0 && latin === 0) return 'en';
  return bangla > latin ? 'bn' : 'en';
}

export function resolveLanguage(text = '', requested = 'auto') {
  const selected = String(requested || 'auto').trim();
  if (selected && selected.toLowerCase() !== 'auto') return selected;
  return detectLanguage(text);
}

export function resolveSpeechLocale(text = '', requested = 'auto') {
  const selected = String(requested || 'auto').trim();
  if (selected && selected.toLowerCase() !== 'auto') return selected;
  return detectLanguage(text) === 'bn' ? 'bn-BD' : 'en-US';
}
