import type { TextItem } from 'pdfjs-dist/types/src/display/api';
import { formatLink } from '@/lib/links';

interface PdfLink {
  url: string;
  // Left, bottom, right and top edges on the page.
  rect: [number, number, number, number];
}

export function readPdfLinks(annotations: { subtype?: string; url?: string; rect?: number[] }[]): PdfLink[] {
  return annotations.flatMap(({ subtype, url, rect }) => {
    if (subtype !== 'Link' || !url || rect?.length !== 4) return [];
    const [x1, y1, x2, y2] = rect;
    return [{ url, rect: [Math.min(x1, x2), Math.min(y1, y2), Math.max(x1, x2), Math.max(y1, y2)] }];
  });
}

const measure = (() => {
  let context: CanvasRenderingContext2D | null | undefined;
  return (text: string): number => {
    context ??= document.createElement('canvas').getContext('2d');
    return context ? context.measureText(text).width : text.length;
  };
})();

// Splits a piece of PDF text into words and finds the link, if any, that covers each one.
function linkWords(item: TextItem, links: PdfLink[]): { text: string; link?: PdfLink }[] {
  const left = item.transform[4];
  const middle = item.transform[5] + item.height * 0.3;
  const onLine = links.filter(({ rect }) => middle >= rect[1] && middle <= rect[3]);
  if (onLine.length === 0) return [{ text: item.str }];

  // A PDF gives only the width of the whole piece, so estimate where each word sits within it.
  const scale = item.width / (measure(item.str) || 1);
  let before = '';
  return item.str.split(/(\s+)/).filter(Boolean).map((text) => {
    const center = left + (measure(before) + measure(text) / 2) * scale;
    before += text;
    return { text, link: onLine.find(({ rect }) => center >= rect[0] && center <= rect[2]) };
  });
}

// Joins the text of a page, writing linked words as [text](address).
export function joinPdfText(items: TextItem[], links: PdfLink[]): string {
  let output = '';
  let label = '';
  let current: string | undefined;
  const written = new Set<string>();

  const finishLink = () => {
    if (current === undefined) return;
    const formatted = formatLink(label, current);
    // Spaces around the words are not part of the link.
    if (formatted) {
      output += label.match(/^\s*/)![0] + formatted + label.match(/\s*$/)![0];
      written.add(current);
    } else {
      output += label;
    }
    label = '';
    current = undefined;
  };

  for (const item of items) {
    for (const { text, link } of linkWords(item, links)) {
      if (!text.trim() && current !== undefined) {
        label += text;
        continue;
      }
      if (link?.url !== current) finishLink();
      if (link) {
        current = link.url;
        label += text;
      } else {
        output += text;
      }
    }
    const gap = item.hasEOL ? '\n' : ' ';
    if (current !== undefined) label += gap;
    else output += gap;
  }
  finishLink();

  // Links on icons or pictures have no words, so list their addresses.
  const unnamed = [...new Set(links.map(({ url }) => url))].filter((url) => !written.has(url));
  for (const url of unnamed) {
    const formatted = formatLink(url.replace(/^(mailto|tel):/i, ''), url);
    if (formatted) output += `\n${formatted}`;
  }
  return output;
}
