import type { DetectedTableInfo, TableColumnInfo } from '@shared/types';

export interface CheckboxHandle {
  element: HTMLElement;
  isNativeInput: boolean;
  isDisabled: boolean;
  isChecked: () => boolean;
}

export interface DetectedRowHandle {
  rowIndex: number;
  rowElement: HTMLElement;
  cellTexts: string[];
  checkbox: CheckboxHandle | null;
  isHidden: boolean;
}

export interface DetectedTableHandle {
  info: DetectedTableInfo;
  rootElement: HTMLElement;
  rows: DetectedRowHandle[];
}

function isElementHidden(el: HTMLElement): boolean {
  if (el.hasAttribute('hidden') || el.getAttribute('aria-hidden') === 'true') {
    return true;
  }
  if (el.style.display === 'none' || el.style.visibility === 'hidden') {
    return true;
  }
  const style = el.ownerDocument.defaultView?.getComputedStyle(el);
  if (style) {
    if (style.display === 'none' || style.visibility === 'hidden') {
      return true;
    }
  }
  return false;
}

function isCheckboxDisabled(el: HTMLElement): boolean {
  if (el instanceof HTMLInputElement) {
    return el.disabled;
  }
  return (
    el.getAttribute('aria-disabled') === 'true' ||
    el.hasAttribute('disabled')
  );
}

function createCheckboxHandle(el: HTMLElement): CheckboxHandle {
  const isNativeInput =
    el instanceof HTMLInputElement && el.type.toLowerCase() === 'checkbox';
  return {
    element: el,
    isNativeInput,
    isDisabled: isCheckboxDisabled(el),
    isChecked: () => {
      if (isNativeInput) {
        return (el as HTMLInputElement).checked;
      }
      return el.getAttribute('aria-checked') === 'true';
    },
  };
}

function findRowCheckbox(
  rowEl: HTMLElement,
  excludeElements?: Set<HTMLElement>
): CheckboxHandle | null {
  // Prefer native checkbox input
  const nativeInputs = rowEl.querySelectorAll<HTMLInputElement>(
    'input[type="checkbox"]'
  );
  for (const input of nativeInputs) {
    if (excludeElements?.has(input)) continue;
    return createCheckboxHandle(input);
  }

  // Fallback to ARIA checkbox
  const ariaCheckbox = rowEl.querySelector<HTMLElement>('[role="checkbox"]');
  if (ariaCheckbox && !excludeElements?.has(ariaCheckbox)) {
    return createCheckboxHandle(ariaCheckbox);
  }

  return null;
}

function extractText(el: Element): string {
  return (el.textContent ?? '').replace(/\s+/g, ' ').trim();
}

function isHeaderCheckboxElement(el: HTMLElement): boolean {
  if (el.closest('thead')) return true;
  if (el.closest('th')) return true;
  if (el.closest('[role="columnheader"]')) return true;
  const ariaLabel = (el.getAttribute('aria-label') ?? '').toLowerCase();
  if (ariaLabel.includes('select all') || ariaLabel.includes('all rows')) {
    return true;
  }
  return false;
}

function extractHtmlTable(
  table: HTMLTableElement,
  index: number,
  isIframe: boolean,
  frameHref?: string
): DetectedTableHandle | null {
  const headerCheckboxes = new Set<HTMLElement>();
  const columns: TableColumnInfo[] = [];

  // Identify header row(s)
  const thead = table.tHead;
  let headerRow: HTMLTableRowElement | null = null;
  if (thead && thead.rows.length > 0) {
    headerRow = thead.rows[thead.rows.length - 1];
  } else if (table.rows.length > 0) {
    const firstRow = table.rows[0];
    const hasTh = firstRow.querySelector('th') !== null;
    if (hasTh) {
      headerRow = firstRow;
    }
  }

  if (headerRow) {
    const headerCells = Array.from(headerRow.cells);
    headerCells.forEach((cell, colIdx) => {
      const text = extractText(cell);
      columns.push({
        index: colIdx,
        label: text || `Column ${colIdx + 1}`,
      });
      cell
        .querySelectorAll<HTMLElement>('input[type="checkbox"], [role="checkbox"]')
        .forEach((cb) => headerCheckboxes.add(cb));
    });
  }

  // Collect data rows
  const allRows = Array.from(table.rows);
  const dataRowElements = allRows.filter((tr) => {
    if (tr.closest('thead') || tr.closest('tfoot')) return false;
    if (tr === headerRow) return false;
    // Ignore nested table rows belonging to a child table
    if (tr.closest('table') !== table) return false;
    return true;
  });

  if (dataRowElements.length === 0) return null;

  // Infer columns if no header row existed
  if (columns.length === 0 && dataRowElements[0]) {
    const cellCount = dataRowElements[0].cells.length;
    for (let i = 0; i < cellCount; i++) {
      columns.push({ index: i, label: `Column ${i + 1}` });
    }
  }

  const rows: DetectedRowHandle[] = [];
  let selectableRowCount = 0;

  dataRowElements.forEach((tr, rowIdx) => {
    const cells = Array.from(tr.cells);
    const cellTexts = cells.map((c) => extractText(c));
    let checkbox = findRowCheckbox(tr, headerCheckboxes);
    if (checkbox && isHeaderCheckboxElement(checkbox.element)) {
      checkbox = null;
    }
    if (checkbox && !checkbox.isDisabled) {
      selectableRowCount++;
    }
    rows.push({
      rowIndex: rowIdx,
      rowElement: tr,
      cellTexts,
      checkbox,
      isHidden: isElementHidden(tr),
    });
  });

  const caption = table.caption ? extractText(table.caption) : '';
  const ariaLabel = table.getAttribute('aria-label') ?? '';
  const label =
    caption ||
    ariaLabel ||
    `HTML Table #${index + 1} (${rows.length} rows)`;

  return {
    info: {
      id: `stcs-table-${index}`,
      label,
      kind: 'html-table',
      rowCount: rows.length,
      selectableRowCount,
      columns,
      hasHeaderCheckbox: headerCheckboxes.size > 0,
      frameInfo: isIframe ? { isIframe, frameHref } : undefined,
    },
    rootElement: table,
    rows,
  };
}

function extractAriaOrDivTable(
  root: HTMLElement,
  kind: 'aria-grid' | 'div-table',
  index: number,
  isIframe: boolean,
  frameHref?: string
): DetectedTableHandle | null {
  const headerCheckboxes = new Set<HTMLElement>();
  const columns: TableColumnInfo[] = [];

  // Look for header cells
  const headerCells = Array.from(
    root.querySelectorAll<HTMLElement>('[role="columnheader"]')
  ).filter((el) => el.closest('[role="table"], [role="grid"], [role="treegrid"]') === root || kind === 'div-table');

  if (headerCells.length > 0) {
    headerCells.forEach((cell, idx) => {
      columns.push({
        index: idx,
        label: extractText(cell) || `Column ${idx + 1}`,
      });
      cell
        .querySelectorAll<HTMLElement>('input[type="checkbox"], [role="checkbox"]')
        .forEach((cb) => headerCheckboxes.add(cb));
    });
  }

  // Find rows
  let rowElements: HTMLElement[] = Array.from(
    root.querySelectorAll<HTMLElement>('[role="row"]')
  ).filter((row) => {
    // Exclude header row if it contains columnheader
    if (row.querySelector('[role="columnheader"]')) return false;
    if (row.closest('[role="rowgroup"]')?.querySelector('[role="columnheader"]')) {
      // Only exclude if this specific row has columnheaders
      return false;
    }
    return true;
  });

  if (rowElements.length === 0 && kind === 'div-table') {
    rowElements = Array.from(
      root.querySelectorAll<HTMLElement>('.table-row, .tr, [data-row-id], [data-rowid]')
    );
  }

  if (rowElements.length === 0) return null;

  const rows: DetectedRowHandle[] = [];
  let selectableRowCount = 0;

  rowElements.forEach((rowEl, rowIdx) => {
    let cellEls = Array.from(
      rowEl.querySelectorAll<HTMLElement>('[role="gridcell"], [role="cell"]')
    );
    if (cellEls.length === 0) {
      cellEls = Array.from(rowEl.children).filter(
        (c): c is HTMLElement => c instanceof HTMLElement
      );
    }

    if (columns.length === 0 && rowIdx === 0) {
      cellEls.forEach((_, idx) => {
        columns.push({ index: idx, label: `Column ${idx + 1}` });
      });
    }

    const cellTexts = cellEls.map((c) => extractText(c));
    let checkbox = findRowCheckbox(rowEl, headerCheckboxes);
    if (checkbox && isHeaderCheckboxElement(checkbox.element)) {
      checkbox = null;
    }
    if (checkbox && !checkbox.isDisabled) {
      selectableRowCount++;
    }

    rows.push({
      rowIndex: rowIdx,
      rowElement: rowEl,
      cellTexts,
      checkbox,
      isHidden: isElementHidden(rowEl),
    });
  });

  const ariaLabel = root.getAttribute('aria-label') ?? '';
  const label =
    ariaLabel ||
    `${kind === 'aria-grid' ? 'ARIA Grid' : 'Div Table'} #${index + 1} (${rows.length} rows)`;

  return {
    info: {
      id: `stcs-table-${index}`,
      label,
      kind,
      rowCount: rows.length,
      selectableRowCount,
      columns,
      hasHeaderCheckbox: headerCheckboxes.size > 0,
      frameInfo: isIframe ? { isIframe, frameHref } : undefined,
    },
    rootElement: root,
    rows,
  };
}

function collectTablesFromDocument(
  doc: Document,
  handles: DetectedTableHandle[],
  isIframe: boolean,
  frameHref?: string
): void {
  // 1. Standard HTML tables
  const htmlTables = Array.from(doc.querySelectorAll('table'));
  for (const table of htmlTables) {
    const handle = extractHtmlTable(table, handles.length, isIframe, frameHref);
    if (handle) {
      handles.push(handle);
    }
  }

  // 2. ARIA tables / grids (not inside an HTML <table>)
  const ariaTables = Array.from(
    doc.querySelectorAll<HTMLElement>('[role="table"], [role="grid"], [role="treegrid"]')
  ).filter((el) => el.tagName !== 'TABLE' && !el.closest('table'));

  for (const ariaTable of ariaTables) {
    const handle = extractAriaOrDivTable(
      ariaTable,
      'aria-grid',
      handles.length,
      isIframe,
      frameHref
    );
    if (handle) {
      handles.push(handle);
    }
  }

  // 3. Div-based tables (e.g. .MuiDataGrid-root, .ag-root, .div-table) not already covered
  const divTables = Array.from(
    doc.querySelectorAll<HTMLElement>(
      '.div-table, .data-table, [data-table], .MuiDataGrid-root, .ag-root-wrapper'
    )
  ).filter(
    (el) =>
      !el.closest('table') &&
      !el.matches('[role="table"], [role="grid"], [role="treegrid"]') &&
      !el.querySelector('[role="table"], [role="grid"], table')
  );

  for (const divTable of divTables) {
    const handle = extractAriaOrDivTable(
      divTable,
      'div-table',
      handles.length,
      isIframe,
      frameHref
    );
    if (handle) {
      handles.push(handle);
    }
  }
}

/**
 * Scans the current document and any accessible same-origin iframes for tables.
 * Prioritizes tables that have selectable row checkboxes.
 */
export function detectAllTables(rootDoc: Document = document): DetectedTableHandle[] {
  const handles: DetectedTableHandle[] = [];
  collectTablesFromDocument(rootDoc, handles, false);

  // Scan accessible same-origin iframes
  const iframes = Array.from(rootDoc.querySelectorAll('iframe'));
  for (const iframe of iframes) {
    try {
      const iframeDoc = iframe.contentDocument;
      if (iframeDoc) {
        const href = iframe.getAttribute('src') ?? iframeDoc.location?.href;
        collectTablesFromDocument(iframeDoc, handles, true, href);
      }
    } catch {
      // Cross-origin iframe: skip gracefully without throwing
    }
  }

  // Sort tables with checkboxes first, preserving relative order
  handles.sort((a, b) => {
    const aHas = a.info.selectableRowCount > 0 ? 1 : 0;
    const bHas = b.info.selectableRowCount > 0 ? 1 : 0;
    return bHas - aHas;
  });

  // Re-index IDs cleanly after sorting
  handles.forEach((h, idx) => {
    h.info.id = `stcs-table-${idx}`;
  });

  return handles;
}
