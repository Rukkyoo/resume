// A changed stretch of a text, as character positions.
export interface TextRange {
  start: number;
  end: number;
}

interface Word extends TextRange {
  key: string;
  // Small words such as "of" say little on their own, so they follow the words around them.
  minor: boolean;
}

const WORD = /[$£€]?[\p{L}\p{N}\p{M}]+(?:(?:[.'’&]|(?<=\p{N}),(?=\p{N}))[\p{L}\p{N}\p{M}]+)*[+#%]*/gu;

// Longest passages are matched first, so a repeated word pairs up with its own sentence.
const RUN_LENGTHS = [8, 5, 3, 2, 1];

// A match this long is accepted at once, which keeps very repetitive texts fast.
const LONG_ENOUGH = 40;

function toWords(text: string): Word[] {
  return Array.from(text.matchAll(WORD), (match) => ({
    key: match[0].normalize('NFC').toLowerCase().replace(/,/g, '').replace(/’/g, "'"),
    minor: /^\p{Ll}{1,3}$/u.test(match[0]),
    start: match.index,
    end: match.index + match[0].length,
  }));
}

function changedRanges(words: Word[], runs: number[]): TextRange[] {
  const isChanged = (i: number) => i >= 0 && i < words.length && runs[i] === 0;
  const ranges: TextRange[] = [];
  let previousChanged = false;
  words.forEach((word, i) => {
    const changed =
      isChanged(i) || (runs[i] === 1 && word.minor && (isChanged(i - 1) || isChanged(i + 1)));
    if (changed && previousChanged) ranges[ranges.length - 1].end = word.end;
    else if (changed) ranges.push({ start: word.start, end: word.end });
    previousChanged = changed;
  });
  return ranges;
}

// Finds the wording that only one of the texts has. Passages that merely moved count as unchanged.
export function compareTexts(before: string, after: string): { removed: TextRange[]; added: TextRange[] } {
  const a = toWords(before);
  const b = toWords(after);
  // Length of the matched passage each word belongs to, or 0 while it has no match.
  const aRuns = new Array<number>(a.length).fill(0);
  const bRuns = new Array<number>(b.length).fill(0);

  const matchLength = (i: number, j: number) => {
    let n = 0;
    while (
      i + n < a.length && j + n < b.length &&
      aRuns[i + n] === 0 && bRuns[j + n] === 0 &&
      a[i + n].key === b[j + n].key
    ) n++;
    return n;
  };

  for (const length of RUN_LENGTHS) {
    const keyAt = (words: Word[], i: number) =>
      words.slice(i, i + length).map((word) => word.key).join(' ');
    const positions = new Map<string, number[]>();
    for (let i = 0; i + length <= a.length; i++) {
      if (aRuns[i] !== 0) continue;
      const key = keyAt(a, i);
      const list = positions.get(key);
      if (list) list.push(i);
      else positions.set(key, [i]);
    }

    for (let j = 0; j + length <= b.length; j++) {
      if (bRuns[j] !== 0) continue;
      let best = 0;
      let bestStart = 0;
      for (const i of positions.get(keyAt(b, j)) ?? []) {
        const n = matchLength(i, j);
        if (n > best) {
          best = n;
          bestStart = i;
        }
        if (best >= (length === 1 ? 1 : LONG_ENOUGH)) break;
      }
      if (best < length) continue;
      aRuns.fill(best, bestStart, bestStart + best);
      bRuns.fill(best, j, j + best);
      j += best - 1;
    }
  }

  return { removed: changedRanges(a, aRuns), added: changedRanges(b, bRuns) };
}
