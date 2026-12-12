import { FRENCH_PASSPHRASE_WORDS } from '../data/frenchWords';

export interface PassphraseOptions {
  wordCount: 3 | 4 | 5;
  capitalize: boolean;
  addNumbers: boolean;
  separator: '-' | '.' | ' ';
}

function secureRandomInt(max: number): number {
  const array = new Uint32Array(1);
  const limit = Math.floor(0xffffffff / max) * max;
  let value = 0;
  do {
    window.crypto.getRandomValues(array);
    value = array[0];
  } while (value >= limit);
  return value % max;
}

export function generateFrenchPassphrase(options: PassphraseOptions): string {
  const chosen: string[] = [];
  const usedIndices = new Set<number>();

  while (chosen.length < options.wordCount) {
    const idx = secureRandomInt(FRENCH_PASSPHRASE_WORDS.length);
    if (usedIndices.has(idx)) continue;
    usedIndices.add(idx);
    const rawWord = FRENCH_PASSPHRASE_WORDS[idx];
    chosen.push(options.capitalize ? rawWord : rawWord.toLowerCase());
  }

  if (options.addNumbers) {
    const twoDigits = 10 + secureRandomInt(90);
    chosen.push(String(twoDigits));
  }

  return chosen.join(options.separator);
}

export type PasswordStrengthLevel = 'weak' | 'medium' | 'strong' | 'very-strong';

export interface PasswordEvaluation {
  level: PasswordStrengthLevel;
  label: string;
  resistanceEstimate: string;
  reasons: string[];
  scorePercent: number;
}

const COMMON_WEAK_WORDS = [
  '123456',
  '12345678',
  'password',
  'motdepasse',
  'azerty',
  'qwerty',
  'soleil',
  'bonjour',
  'doudou',
  'admin',
  'chouchou',
  'marseille',
  'paris',
  'france',
  'famille',
  'amour',
  '000000',
  '111111',
  '987654',
  'abcdef',
];

export function evaluatePasswordLocally(password: string): PasswordEvaluation {
  const reasons: string[] = [];
  const lower = password.toLowerCase();

  let poolSize = 0;
  if (/[a-z]/.test(password)) poolSize += 26;
  if (/[A-Z]/.test(password)) poolSize += 26;
  if (/[0-9]/.test(password)) poolSize += 10;
  if (/[^a-zA-Z0-9]/.test(password)) poolSize += 30;

  let entropy = password.length * (poolSize > 0 ? Math.log2(poolSize) : 0);

  if (password.length < 8) {
    reasons.push('Trop court : essayez d’atteindre au moins 12 caractères (ou 4 mots simples).');
    entropy = Math.min(entropy, 26);
  } else if (password.length < 12) {
    reasons.push('Un peu juste en longueur : ajouter un mot ou quelques caractères le rendrait nettement plus sûr.');
  } else {
    reasons.push(`Bonne longueur (${password.length} caractères) : la longueur est ce qui protège le mieux.`);
  }

  const matchedWeak = COMMON_WEAK_WORDS.find((w) => lower.includes(w));
  if (matchedWeak) {
    reasons.push(`Contient un mot ou une suite très courante (« ${matchedWeak} ») que les robots testent en premier.`);
    entropy -= 25;
  }

  if (/(?:19[3-9]\d|20[0-2]\d)/.test(password)) {
    reasons.push('Contient un nombre qui ressemble à une année (ex. date de naissance), facile à deviner.');
    entropy -= 12;
  }

  if (/(?:0123|1234|2345|3456|4567|5678|6789|9876|8765|7654)/.test(password)) {
    reasons.push('Contient une suite de chiffres consécutifs facile à deviner.');
    entropy -= 14;
  }

  if (/(.)\1{2,}/.test(password)) {
    reasons.push('Contient le même caractère répété plusieurs fois de suite.');
    entropy -= 10;
  }

  const hasUpper = /[A-Z]/.test(password);
  const hasLower = /[a-z]/.test(password);
  const hasDigit = /\d/.test(password);
  const hasSymbol = /[^a-zA-Z0-9]/.test(password);
  const varieties = [hasUpper, hasLower, hasDigit, hasSymbol].filter(Boolean).length;

  if (varieties <= 1 && password.length < 16) {
    reasons.push('Mélanger au moins des lettres, des chiffres ou des tirets entre des mots augmente fortement la protection.');
  }

  if (entropy < 34) {
    return {
      level: 'weak',
      label: 'Très fragile',
      resistanceEstimate: 'Quelques secondes à quelques minutes face à un programme automatique.',
      reasons,
      scorePercent: 25,
    };
  }

  if (entropy < 54) {
    return {
      level: 'medium',
      label: 'Moyen',
      resistanceEstimate: 'Quelques heures à quelques semaines : insuffisant pour votre boîte mail ou votre banque.',
      reasons,
      scorePercent: 52,
    };
  }

  if (entropy < 76) {
    return {
      level: 'strong',
      label: 'Solide',
      resistanceEstimate: 'Plusieurs années : adapté à la plupart de vos comptes du quotidien.',
      reasons,
      scorePercent: 78,
    };
  }

  return {
    level: 'very-strong',
    label: 'Très solide',
    resistanceEstimate: 'Des siècles : excellente protection, même pour vos comptes les plus importants.',
    reasons,
    scorePercent: 100,
  };
}
