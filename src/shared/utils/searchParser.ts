import type { SearchParseResult } from '@shared/types';

/**
 * Parses user-provided search text supporting newline-separated and comma-separated items.
 * Trims whitespace, ignores empty tokens, and detects duplicates (case-preserved first occurrence).
 */
export function parseSearchInput(
  rawText: string,
  caseSensitive = false
): SearchParseResult {
  if (!rawText || !rawText.trim()) {
    return { rawCount: 0, uniqueTerms: [], duplicates: [] };
  }

  // Split by newlines or commas
  const tokens = rawText
    .split(/[\r\n,]+/)
    .map((t) => t.trim())
    .filter((t) => t.length > 0);

  const seen = new Map<string, string>();
  const uniqueTerms: string[] = [];
  const duplicateSet = new Set<string>();

  for (const token of tokens) {
    const key = caseSensitive ? token : token.toLowerCase();
    if (seen.has(key)) {
      duplicateSet.add(token);
    } else {
      seen.set(key, token);
      uniqueTerms.push(token);
    }
  }

  return {
    rawCount: tokens.length,
    uniqueTerms,
    duplicates: Array.from(duplicateSet),
  };
}
