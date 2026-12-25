export interface TextRun {
  text: string;
  bold: boolean;
}

export interface ResumeBlock {
  type: 'name' | 'section' | 'entry' | 'bullet' | 'text';
  runs: TextRun[];
}

function toRuns(text: string): TextRun[] {
  return text
    .split(/(\*\*.+?\*\*)/)
    .filter(Boolean)
    .map((part) =>
      part.length > 4 && part.startsWith('**') && part.endsWith('**')
        ? { text: part.slice(2, -2), bold: true }
        : { text: part, bold: false }
    );
}

// Splits a tailored resume into blocks shared by the preview and the PDF and DOCX exports.
export function parseResumeMarkdown(markdown: string): ResumeBlock[] {
  const blocks: ResumeBlock[] = [];
  for (const rawLine of markdown.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || /^([-*_]\s*){3,}$/.test(line)) continue;

    const heading = /^(#{1,6})\s+(.+)$/.exec(line);
    const bullet = /^[-*•]\s+(.+)$/.exec(line);
    if (heading) {
      const level = heading[1].length;
      blocks.push({
        type: level === 1 ? 'name' : level === 2 ? 'section' : 'entry',
        runs: [{ text: heading[2].replace(/\*\*/g, ''), bold: false }],
      });
    } else if (bullet) {
      blocks.push({ type: 'bullet', runs: toRuns(bullet[1]) });
    } else {
      blocks.push({ type: 'text', runs: toRuns(line) });
    }
  }
  return blocks;
}

function numbersIn(text: string): string[] {
  return (text.match(/\d+(?:[.,]\d+)*/g) ?? []).map((n) => n.replace(/,/g, ''));
}

// Numbers in the rewrite that the original never mentions: a sign the AI may have made one up.
export function findNewNumbers(original: string, rewritten: string): string[] {
  const known = new Set(numbersIn(original));
  return [...new Set(numbersIn(rewritten))].filter((n) => !known.has(n));
}
