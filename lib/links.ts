export interface LinkedText {
  text: string;
  // Address the text opens, if it is a link.
  link?: string;
}

const REST_OF_URL = String.raw`[^\s|<>()\[\]]`;
const LINK_PATTERN = new RegExp(
  [
    String.raw`\[([^\[\]\n]+)\]\(((?:https?:\/\/|mailto:|tel:)[^\s()]+)\)`,
    String.raw`(https?:\/\/${REST_OF_URL}+)`,
    String.raw`([\p{L}\p{N}._%+-]+@[\p{L}\p{N}-]+(?:\.[\p{L}\p{N}-]+)+)`,
    // Without "https://", only obvious addresses count, so "Node.js/Express" is not taken for one.
    String.raw`(?<![\p{L}\p{N}@.\/-])((?:www\.|(?:[a-z]{2,3}\.)?(?:linkedin|github|gitlab|bitbucket|behance|dribbble|medium|kaggle|stackoverflow)\.(?:com|net|org)\/)${REST_OF_URL}+)`,
  ].join('|'),
  'giu'
);

// Splits text into plain parts and links, which are written as [text](address) or as a bare address.
export function splitLinks(text: string): LinkedText[] {
  const parts: LinkedText[] = [];
  let position = 0;
  for (const match of text.matchAll(LINK_PATTERN)) {
    const [whole, label, address, url, email, bareUrl] = match;
    let part: LinkedText;
    let length = whole.length;
    if (label) {
      part = { text: label, link: address };
    } else if (email) {
      part = { text: email, link: `mailto:${email}` };
    } else {
      // A full stop or comma after an address belongs to the sentence.
      const shown = (url ?? bareUrl).replace(/[.,;:!?'"]+$/, '');
      length = shown.length;
      part = { text: shown, link: url ? shown : `https://${shown}` };
    }
    if (match.index > position) parts.push({ text: text.slice(position, match.index) });
    parts.push(part);
    position = match.index + length;
  }
  if (position < text.length) parts.push({ text: text.slice(position) });
  return parts;
}

// The text as a reader sees it, without the addresses behind links.
export function withoutLinkAddresses(text: string): string {
  return splitLinks(text).map((part) => part.text).join('');
}

function linkKey(link: string): string {
  return link.toLowerCase().replace(/^(https?:\/\/(www\.)?|mailto:|tel:)/, '').replace(/\/+$/, '');
}

// Writes a link found in a document so that splitLinks reads it back; returns null for unsupported addresses.
export function formatLink(label: string, address: string): string | null {
  if (!/^(https?:\/\/|mailto:|tel:)/i.test(address)) return null;
  const link = address.trim().replace(/\s/g, '%20').replace(/\(/g, '%28').replace(/\)/g, '%29');
  const text = label.replace(/[[\]]/g, '').replace(/\s+/g, ' ').trim();

  // Text that already shows the address stays as it is. Long ones may have been wrapped over two lines.
  const joined = text.replace(/ /g, '');
  const [first, ...others] = splitLinks(joined);
  if (first?.link && others.length === 0 && linkKey(first.link) === linkKey(link)) return joined;
  return /[\p{L}\p{N}]/u.test(text) ? `[${text}](${link})` : null;
}

// Links in the original that the rewrite no longer has, as the reader saw them.
export function findMissingLinks(original: string, rewritten: string): LinkedText[] {
  const seen = new Set(splitLinks(rewritten).flatMap(({ link }) => (link ? [linkKey(link)] : [])));
  return splitLinks(original).filter(({ link }) => {
    if (!link || seen.has(linkKey(link))) return false;
    seen.add(linkKey(link));
    return true;
  });
}

// Turns [text](address) back into plain text when the original has no such address, as the AI made it up.
export function removeUnknownLinks(original: string, rewritten: string): string {
  const known = new Set(splitLinks(original).flatMap(({ link }) => (link ? [linkKey(link)] : [])));
  return rewritten.replace(/\[([^\[\]\n]+)\]\(([^()\s]*)\)/g, (whole, label: string, address: string) =>
    known.has(linkKey(address)) ? whole : label
  );
}
