import { splitLinks } from '@/lib/links';

export interface TextRun {
  text: string;
  bold: boolean;
  link?: string;
}

export interface ResumeBlock {
  type: 'name' | 'section' | 'entry' | 'bullet' | 'text' | 'paragraph';
  runs: TextRun[];
}

function toRuns(text: string): TextRun[] {
  return text
    .replace(/\[\*\*([^\]]+)\*\*\](\([^)]*\))/g, '**[$1]$2**')
    .split(/(\*\*.+?\*\*)/)
    .filter(Boolean)
    .flatMap((part) => {
      const bold = part.length > 4 && part.startsWith('**') && part.endsWith('**');
      return splitLinks(bold ? part.slice(2, -2) : part).map((run) => ({ ...run, bold }));
    });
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
        runs: toRuns(heading[2].replace(/\*\*/g, '')),
      });
    } else if (bullet) {
      blocks.push({ type: 'bullet', runs: toRuns(bullet[1]) });
    } else {
      blocks.push({ type: 'text', runs: toRuns(line) });
    }
  }
  return blocks;
}

// Splits a plain-text letter into lines; the last line of each paragraph is a "paragraph" block with space after it.
export function parseLetter(letter: string): ResumeBlock[] {
  return letter
    .trim()
    .split(/\r?\n\s*\n/)
    .flatMap((paragraph) => {
      const lines = paragraph.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
      return lines.map((text, i): ResumeBlock => ({
        type: i === lines.length - 1 ? 'paragraph' : 'text',
        runs: splitLinks(text).map((run) => ({ ...run, bold: false })),
      }));
    });
}

function numbersIn(text: string): string[] {
  return (text.match(/\d+(?:[.,]\d+)*/g) ?? []).map((n) => n.replace(/,/g, ''));
}

// Numbers in the rewrite that the original never mentions: a sign the AI may have made one up.
export function findNewNumbers(original: string, rewritten: string): string[] {
  const known = new Set(numbersIn(original));
  return [...new Set(numbersIn(rewritten))].filter((n) => !known.has(n));
}
