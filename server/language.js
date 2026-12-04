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

  // Prefer the dominant writing system for mixed Bangla-English messages.
  // A Bangla tie is resolved as Bangla; punctuation and spaces do not count.
  if (bangla > 0 && bangla >= latin) return 'bn';
  if (latin > 0) return 'en';

  // Detect Bangla written in Latin letters (Banglish), e.g. "Jante chai koi cila".
  const tokens = value.toLowerCase().match(/[a-z]+/g) || [];
  const banglishWords = new Set([
    'ami','amar','amra','tumi','tomar','tomake','apni','apnar','amake',
    'kothay','kothai','koi','kotha','keno','kivabe','ki','kemon',
    'jante','chai','chao','cai','bol','bolo','bolen','bolcho',
    'chila','cila','chilo','chhile','chilen','chilam','ache','ase','asey',
    'nai','nei','hobe','hoy','hoise','hoiche','hocche','korcho','korchho',
    'korben','korbo','korlam','korle','gecho','gechile','gechila','gela',
    'gele','daw','dao','den','diben','janaw','janio','bujhi','bujhlam',
    'accha','acha','thik','valo','bhalo','onek','ekhon','akhon','gotokal',
    'ajke','kalke','raat','rat','shokal','dupure','ekhane','okhane',
    'kothao','tahole','abar','kar','kake','konta'
  ]);
  const transliterationScore = tokens.reduce((score, token) => score + (banglishWords.has(token) ? 1 : 0), 0);
  if (transliterationScore >= 1) return 'bn';

  return 'en';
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
