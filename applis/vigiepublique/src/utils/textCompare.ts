export interface HighlightedSegment {
  text: string;
  matched: boolean;
}

export interface TextComparisonResult {
  similarityPercent: number;
  coverageA: number;
  coverageB: number;
  sharedSequences: string[];
  segmentsA: HighlightedSegment[];
  segmentsB: HighlightedSegment[];
  wordCountA: number;
  wordCountB: number;
}

interface Token {
  raw: string;
  norm: string;
  start: number;
  end: number;
}

function normalizeWord(word: string): string {
  return word
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]/g, '');
}

function tokenize(text: string): Token[] {
  const tokens: Token[] = [];
  const regex = /[A-Za-zÀ-ÖØ-öø-ÿ0-9'-]+/g;
  for (const match of text.matchAll(regex)) {
    const raw = match[0];
    const start = match.index ?? 0;
    const norm = normalizeWord(raw);
    if (norm.length > 0) {
      tokens.push({ raw, norm, start, end: start + raw.length });
    }
  }
  return tokens;
}

function buildSegments(text: string, tokens: Token[], matchedFlags: boolean[]): HighlightedSegment[] {
  if (!text) return [];
  const ranges: Array<{ start: number; end: number }> = [];

  let i = 0;
  while (i < tokens.length) {
    if (matchedFlags[i]) {
      const start = tokens[i].start;
      let end = tokens[i].end;
      while (i + 1 < tokens.length && matchedFlags[i + 1]) {
        i++;
        end = tokens[i].end;
      }
      ranges.push({ start, end });
    }
    i++;
  }

  const segments: HighlightedSegment[] = [];
  let cursor = 0;
  for (const r of ranges) {
    if (r.start > cursor) {
      segments.push({ text: text.slice(cursor, r.start), matched: false });
    }
    segments.push({ text: text.slice(r.start, r.end), matched: true });
    cursor = r.end;
  }
  if (cursor < text.length) {
    segments.push({ text: text.slice(cursor), matched: false });
  }
  return segments;
}

export function compareTextsLocal(
  textA: string,
  textB: string,
  minWindow = 4
): TextComparisonResult {
  const tokensA = tokenize(textA);
  const tokensB = tokenize(textB);

  if (tokensA.length === 0 || tokensB.length === 0) {
    return {
      similarityPercent: 0,
      coverageA: 0,
      coverageB: 0,
      sharedSequences: [],
      segmentsA: textA ? [{ text: textA, matched: false }] : [],
      segmentsB: textB ? [{ text: textB, matched: false }] : [],
      wordCountA: tokensA.length,
      wordCountB: tokensB.length,
    };
  }

  const k = Math.max(2, Math.min(minWindow, tokensA.length, tokensB.length));
  const shinglesB = new Map<string, number[]>();

  for (let i = 0; i <= tokensB.length - k; i++) {
    const key = tokensB
      .slice(i, i + k)
      .map((t) => t.norm)
      .join(' ');
    const list = shinglesB.get(key) || [];
    list.push(i);
    shinglesB.set(key, list);
  }

  const matchedA = new Array<boolean>(tokensA.length).fill(false);
  const matchedB = new Array<boolean>(tokensB.length).fill(false);
  const sharedKeys = new Set<string>();
  const shinglesASet = new Set<string>();

  for (let i = 0; i <= tokensA.length - k; i++) {
    const key = tokensA
      .slice(i, i + k)
      .map((t) => t.norm)
      .join(' ');
    shinglesASet.add(key);
    const positionsInB = shinglesB.get(key);
    if (positionsInB) {
      sharedKeys.add(key);
      for (let offset = 0; offset < k; offset++) {
        matchedA[i + offset] = true;
      }
      for (const posB of positionsInB) {
        for (let offset = 0; offset < k; offset++) {
          matchedB[posB + offset] = true;
        }
      }
    }
  }

  const unionSize = new Set([...shinglesASet, ...shinglesB.keys()]).size;
  const similarityPercent = unionSize > 0 ? Math.round((sharedKeys.size / unionSize) * 100) : 0;

  const matchedCountA = matchedA.filter(Boolean).length;
  const matchedCountB = matchedB.filter(Boolean).length;
  const coverageA = Math.round((matchedCountA / tokensA.length) * 100);
  const coverageB = Math.round((matchedCountB / tokensB.length) * 100);

  const segmentsA = buildSegments(textA, tokensA, matchedA);
  const segmentsB = buildSegments(textB, tokensB, matchedB);

  const sharedSequences = Array.from(
    new Set(
      segmentsA
        .filter((s) => s.matched)
        .map((s) => s.text.replace(/\s+/g, ' ').trim())
        .filter((s) => s.length >= 12)
    )
  ).slice(0, 15);

  return {
    similarityPercent,
    coverageA,
    coverageB,
    sharedSequences,
    segmentsA,
    segmentsB,
    wordCountA: tokensA.length,
    wordCountB: tokensB.length,
  };
}
