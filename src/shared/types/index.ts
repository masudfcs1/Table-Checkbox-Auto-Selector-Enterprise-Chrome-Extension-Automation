export type MatchMode = 'exact' | 'contains' | 'startsWith' | 'endsWith';

export type SelectionAction =
  | 'preview'
  | 'selectMatching'
  | 'unselectMatching'
  | 'selectAllMatching'
  | 'clearExtensionSelection'
  | 'invertMatchingSelection';

export interface TableColumnInfo {
  index: number;
  label: string;
}

export interface DetectedTableInfo {
  id: string;
  label: string;
  kind: 'html-table' | 'aria-grid' | 'div-table';
  rowCount: number;
  selectableRowCount: number;
  columns: TableColumnInfo[];
  hasHeaderCheckbox: boolean;
  frameInfo?: {
    isIframe: boolean;
    frameHref?: string;
  };
}

export interface SearchParseResult {
  rawCount: number;
  uniqueTerms: string[];
  duplicates: string[];
}

export interface MatchSearchOptions {
  queryText: string;
  tableId: string;
  matchMode: MatchMode;
  caseSensitive: boolean;
  columnIndex: number | 'all';
  selectionDelayMs: number;
  highlightDurationMs: number;
}

export interface MatchedRowPreview {
  rowIndex: number;
  matchedTerm: string;
  matchedCellText: string;
  rowSummary: string;
  hasCheckbox: boolean;
  isDisabled: boolean;
  isChecked: boolean;
  selectedByExtension: boolean;
}

export interface SelectionSummary {
  totalSearchItems: number;
  uniqueSearchItems: number;
  duplicateItems: string[];
  matchedRowCount: number;
  matchedTermCount: number;
  successfullySelected: number;
  successfullyUnselected: number;
  alreadySelected: number;
  notFoundItems: string[];
  disabledOrMissingCount: number;
  totalTableRows: number;
  extensionSelectedCount: number;
  aborted: boolean;
}

export interface SelectionProgress {
  processed: number;
  total: number;
  currentTerm?: string;
  running: boolean;
}

export interface SavedSearchList {
  id: string;
  name: string;
  itemsText: string;
  createdAt: number;
  updatedAt: number;
}

export interface SitePreference {
  hostname: string;
  matchMode?: MatchMode;
  caseSensitive?: boolean;
  columnIndex?: number | 'all';
  selectionDelayMs?: number;
  autoDetect?: boolean;
}

export interface ExtensionSettings {
  defaultMatchMode: MatchMode;
  defaultCaseSensitive: boolean;
  selectionDelayMs: number;
  highlightDurationMs: number;
  rememberLastSearch: boolean;
  autoDetectTables: boolean;
  sitePreferences: Record<string, SitePreference>;
}

export interface RuntimeTabState {
  url: string;
  hostname: string;
  tables: DetectedTableInfo[];
  activeTableId: string | null;
  extensionSelectedCount: number;
  lastSummary: SelectionSummary | null;
  observerActive: boolean;
  lastMutationAt: number | null;
}

export type ContentMessage =
  | { type: 'PING' }
  | { type: 'DETECT_TABLES' }
  | { type: 'RUN_SELECTION'; action: SelectionAction; options: MatchSearchOptions }
  | { type: 'STOP_SELECTION' }
  | { type: 'GET_STATE' }
  | { type: 'HIGHLIGHT_TABLE'; tableId: string }
  | { type: 'SET_OBSERVER'; enabled: boolean };

export type ContentResponse<T = unknown> =
  | { ok: true; data: T }
  | { ok: false; error: string };
