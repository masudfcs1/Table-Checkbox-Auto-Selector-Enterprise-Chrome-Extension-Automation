import type {
  MatchMode,
  MatchedRowPreview,
  SearchParseResult,
} from '@shared/types';
import { parseSearchInput } from '@shared/utils/searchParser';
import type { DetectedRowHandle, DetectedTableHandle } from './table-detector';

export interface RowMatch {
  row: DetectedRowHandle;
  matchedTerm: string;
  matchedCellText: string;
}

export interface MatchEvaluationResult {
  parseResult: SearchParseResult;
  matchedRows: RowMatch[];
  previews: MatchedRowPreview[];
  matchedTerms: Set<string>;
  notFoundItems: string[];
}

function normalize(text: string, caseSensitive: boolean): string {
  return caseSensitive ? text.trim() : text.trim().toLowerCase();
}

export function matchCellAgainstTerms(
  cellText: string,
  normalizedTerms: { normalized: string; original: string }[],
  exactMap: Map<string, string> | null,
  mode: MatchMode,
  caseSensitive: boolean
): string | null {
  if (!cellText) return null;
  const cellNorm = normalize(cellText, caseSensitive);
  if (!cellNorm) return null;

  if (mode === 'exact' && exactMap) {
    return exactMap.get(cellNorm) ?? null;
  }

  for (const term of normalizedTerms) {
    switch (mode) {
      case 'exact':
        if (cellNorm === term.normalized) return term.original;
        break;
      case 'contains':
        if (cellNorm.includes(term.normalized)) return term.original;
        break;
      case 'startsWith':
        if (cellNorm.startsWith(term.normalized)) return term.original;
        break;
      case 'endsWith':
        if (cellNorm.endsWith(term.normalized)) return term.original;
        break;
    }
  }

  return null;
}

/**
 * Evaluates search terms against a detected table.
 * Optimized for 5,000+ rows using O(1) Map lookup for exact matching.
 */
export function evaluateTableMatches(
  table: DetectedTableHandle,
  queryText: string,
  matchMode: MatchMode,
  caseSensitive: boolean,
  columnIndex: number | 'all',
  extensionSelectedSet: WeakSet<HTMLElement>,
  previewLimit = 200
): MatchEvaluationResult {
  const parseResult = parseSearchInput(queryText, caseSensitive);
  const { uniqueTerms } = parseResult;

  if (uniqueTerms.length === 0) {
    return {
      parseResult,
      matchedRows: [],
      previews: [],
      matchedTerms: new Set(),
      notFoundItems: [],
    };
  }

  const normalizedTerms = uniqueTerms.map((original) => ({
    original,
    normalized: normalize(original, caseSensitive),
  }));

  const exactMap =
    matchMode === 'exact'
      ? new Map(normalizedTerms.map((t) => [t.normalized, t.original]))
      : null;

  const matchedRows: RowMatch[] = [];
  const previews: MatchedRowPreview[] = [];
  const matchedTerms = new Set<string>();

  for (const row of table.rows) {
    // Gracefully skip hidden rows (e.g., CSS-filtered rows)
    if (row.isHidden) continue;

    let matchedTerm: string | null = null;
    let matchedCellText = '';

    if (columnIndex === 'all') {
      for (let i = 0; i < row.cellTexts.length; i++) {
        const cellText = row.cellTexts[i];
        const hit = matchCellAgainstTerms(
          cellText,
          normalizedTerms,
          exactMap,
          matchMode,
          caseSensitive
        );
        if (hit !== null) {
          matchedTerm = hit;
          matchedCellText = cellText;
          break;
        }
      }
    } else {
      const cellText = row.cellTexts[columnIndex] ?? '';
      const hit = matchCellAgainstTerms(
        cellText,
        normalizedTerms,
        exactMap,
        matchMode,
        caseSensitive
      );
      if (hit !== null) {
        matchedTerm = hit;
        matchedCellText = cellText;
      }
    }

    if (matchedTerm !== null) {
      matchedTerms.add(matchedTerm);
      matchedRows.push({ row, matchedTerm, matchedCellText });

      if (previews.length < previewLimit) {
        const summary = row.cellTexts
          .filter((t) => t.length > 0)
          .slice(0, 4)
          .join(' • ');
        previews.push({
          rowIndex: row.rowIndex,
          matchedTerm,
          matchedCellText,
          rowSummary: summary || matchedCellText,
          hasCheckbox: row.checkbox !== null,
          isDisabled: row.checkbox?.isDisabled ?? false,
          isChecked: row.checkbox?.isChecked() ?? false,
          selectedByExtension: row.checkbox
            ? extensionSelectedSet.has(row.checkbox.element)
            : false,
        });
      }
    }
  }

  const notFoundItems = uniqueTerms.filter((t) => !matchedTerms.has(t));

  return {
    parseResult,
    matchedRows,
    previews,
    matchedTerms,
    notFoundItems,
  };
}
