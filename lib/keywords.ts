export interface JobKeyword {
  term: string;
  // Other spellings of the same thing, e.g. "JS" for "JavaScript".
  aliases: string[];
}

const MAX_KEYWORDS = 25;

function mentions(text: string, term: string): boolean {
  const words = term.trim().split(/[\s-]+/).filter(Boolean);
  if (words.length === 0) return false;
  const pattern = words.map((w) => w.replace(/[.*+?^${}()|[\]\\\/]/g, '\\$&')).join('[\\s-]+');
  // The lookarounds stop "Java" matching "JavaScript", "C" matching "C++" and "R" matching "R&D".
  return new RegExp(`(?<![\\p{L}\\p{N}])${pattern}(?:e?s)?(?![\\p{L}\\p{N}+#&])`, 'iu').test(text);
}

export function hasKeyword(text: string, { term, aliases }: JobKeyword): boolean {
  return [term, ...aliases].some((name) => mentions(text, name));
}

// Reads keywords from untrusted JSON, dropping anything malformed or repeated.
export function parseKeywords(value: unknown): JobKeyword[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  const keywords: JobKeyword[] = [];
  for (const item of value) {
    const term = typeof item?.term === 'string' ? item.term.trim() : '';
    if (!term || term.length > 60 || seen.has(term.toLowerCase())) continue;
    seen.add(term.toLowerCase());
    const aliases = Array.isArray(item.aliases) ? item.aliases : [];
    keywords.push({
      term,
      aliases: aliases
        .filter((a: unknown): a is string => typeof a === 'string' && !!a.trim() && a.length <= 60)
        .slice(0, 5),
    });
  }
  return keywords.slice(0, MAX_KEYWORDS);
}
