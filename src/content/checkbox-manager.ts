import type {
  MatchSearchOptions,
  MatchedRowPreview,
  SelectionAction,
  SelectionSummary,
} from '@shared/types';
import type { CheckboxHandle, DetectedTableHandle } from './table-detector';
import { evaluateTableMatches } from './matching-engine';

const HIGHLIGHT_STYLE_ID = 'stcs-highlight-styles';
const ROW_HIGHLIGHT_CLASS = 'stcs-row-highlight';
const TABLE_HIGHLIGHT_CLASS = 'stcs-table-highlight';

function ensureHighlightStyles(doc: Document): void {
  if (doc.getElementById(HIGHLIGHT_STYLE_ID)) return;
  const style = doc.createElement('style');
  style.id = HIGHLIGHT_STYLE_ID;
  style.textContent = `
    .${ROW_HIGHLIGHT_CLASS} {
      outline: 2px solid #4f46e5 !important;
      outline-offset: -2px !important;
      background-color: rgba(99, 102, 241, 0.14) !important;
      transition: background-color 0.25s ease, outline-color 0.25s ease !important;
    }
    .${TABLE_HIGHLIGHT_CLASS} {
      outline: 3px dashed #4f46e5 !important;
      outline-offset: 2px !important;
    }
  `;
  (doc.head || doc.documentElement).appendChild(style);
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function setCheckboxState(cb: CheckboxHandle, targetState: boolean): boolean {
  if (cb.isDisabled) return false;
  if (cb.isChecked() === targetState) return false;

  const el = cb.element;

  if (cb.isNativeInput) {
    const input = el as HTMLInputElement;
    // Trigger native click so React/Vue/Angular/DOM listeners fire naturally
    input.click();

    // If a framework/controlled wrapper prevented state change or didn't flip, enforce via native setter
    if (input.checked !== targetState) {
      const descriptor = Object.getOwnPropertyDescriptor(
        HTMLInputElement.prototype,
        'checked'
      );
      descriptor?.set?.call(input, targetState);
      input.dispatchEvent(new Event('input', { bubbles: true }));
      input.dispatchEvent(new Event('change', { bubbles: true }));
    }
    return input.checked === targetState;
  }

  // ARIA checkbox
  el.click();
  if (cb.isChecked() !== targetState) {
    el.setAttribute('aria-checked', targetState ? 'true' : 'false');
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }
  return cb.isChecked() === targetState;
}

export class CheckboxManager {
  private extensionSelectedWeak = new WeakSet<HTMLElement>();
  private extensionSelectedRefs = new Set<CheckboxHandle>();
  private abortRequested = false;
  private isRunning = false;
  private highlightTimers = new WeakMap<HTMLElement, number>();

  public getExtensionSelectedSet(): WeakSet<HTMLElement> {
    return this.extensionSelectedWeak;
  }

  public getExtensionSelectedCount(): number {
    let count = 0;
    for (const handle of this.extensionSelectedRefs) {
      if (!handle.element.isConnected) {
        this.extensionSelectedRefs.delete(handle);
        continue;
      }
      if (handle.isChecked() && this.extensionSelectedWeak.has(handle.element)) {
        count++;
      }
    }
    return count;
  }

  public stopSelection(): void {
    if (this.isRunning) {
      this.abortRequested = true;
    }
  }

  public highlightTable(table: DetectedTableHandle, durationMs = 1500): void {
    const doc = table.rootElement.ownerDocument;
    ensureHighlightStyles(doc);
    table.rootElement.classList.add(TABLE_HIGHLIGHT_CLASS);
    table.rootElement.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    setTimeout(() => {
      table.rootElement.classList.remove(TABLE_HIGHLIGHT_CLASS);
    }, durationMs);
  }

  private highlightRow(rowEl: HTMLElement, durationMs: number): void {
    if (durationMs <= 0) return;
    ensureHighlightStyles(rowEl.ownerDocument);
    rowEl.classList.add(ROW_HIGHLIGHT_CLASS);
    const existing = this.highlightTimers.get(rowEl);
    if (existing !== undefined) {
      clearTimeout(existing);
    }
    const timer = window.setTimeout(() => {
      rowEl.classList.remove(ROW_HIGHLIGHT_CLASS);
      this.highlightTimers.delete(rowEl);
    }, durationMs);
    this.highlightTimers.set(rowEl, timer);
  }

  public async executeAction(
    table: DetectedTableHandle,
    action: SelectionAction,
    options: MatchSearchOptions,
    onProgress?: (processed: number, total: number) => void
  ): Promise<{ summary: SelectionSummary; previews: MatchedRowPreview[] }> {
    this.abortRequested = false;
    this.isRunning = true;

    try {
      // Handle Clear Extension Selection separately (does not require search query)
      if (action === 'clearExtensionSelection') {
        let unselected = 0;
        const targets: { handle: CheckboxHandle; rowEl?: HTMLElement }[] = [];

        for (const row of table.rows) {
          if (
            row.checkbox &&
            this.extensionSelectedWeak.has(row.checkbox.element) &&
            row.checkbox.isChecked()
          ) {
            targets.push({ handle: row.checkbox, rowEl: row.rowElement });
          }
        }

        // Also clear any tracked refs from this document if not found in current rows
        for (const ref of Array.from(this.extensionSelectedRefs)) {
          if (!ref.element.isConnected) {
            this.extensionSelectedRefs.delete(ref);
          }
        }

        for (let i = 0; i < targets.length; i++) {
          if (this.abortRequested) break;
          const { handle, rowEl } = targets[i];
          if (setCheckboxState(handle, false)) {
            unselected++;
            this.extensionSelectedWeak.delete(handle.element);
            this.extensionSelectedRefs.delete(handle);
            if (rowEl) this.highlightRow(rowEl, options.highlightDurationMs);
          }
          onProgress?.(i + 1, targets.length);
          if (options.selectionDelayMs > 0 && i < targets.length - 1) {
            await sleep(options.selectionDelayMs);
          }
        }

        return {
          summary: {
            totalSearchItems: 0,
            uniqueSearchItems: 0,
            duplicateItems: [],
            matchedRowCount: 0,
            matchedTermCount: 0,
            successfullySelected: 0,
            successfullyUnselected: unselected,
            alreadySelected: 0,
            notFoundItems: [],
            disabledOrMissingCount: 0,
            totalTableRows: table.rows.length,
            extensionSelectedCount: this.getExtensionSelectedCount(),
            aborted: this.abortRequested,
          },
          previews: [],
        };
      }

      const evaluation = evaluateTableMatches(
        table,
        options.queryText,
        options.matchMode,
        options.caseSensitive,
        options.columnIndex,
        this.extensionSelectedWeak
      );

      let successfullySelected = 0;
      let successfullyUnselected = 0;
      let alreadySelected = 0;
      let disabledOrMissingCount = 0;

      const total = evaluation.matchedRows.length;

      for (let i = 0; i < total; i++) {
        if (this.abortRequested) break;
        const { row } = evaluation.matchedRows[i];

        if (action === 'preview') {
          this.highlightRow(row.rowElement, options.highlightDurationMs);
          if (!row.checkbox || row.checkbox.isDisabled) {
            disabledOrMissingCount++;
          } else if (row.checkbox.isChecked()) {
            alreadySelected++;
          }
          continue;
        }

        if (!row.checkbox || row.checkbox.isDisabled) {
          disabledOrMissingCount++;
          onProgress?.(i + 1, total);
          continue;
        }

        const wasChecked = row.checkbox.isChecked();

        if (action === 'selectMatching' || action === 'selectAllMatching') {
          if (wasChecked) {
            alreadySelected++;
          } else if (setCheckboxState(row.checkbox, true)) {
            successfullySelected++;
            this.extensionSelectedWeak.add(row.checkbox.element);
            this.extensionSelectedRefs.add(row.checkbox);
            this.highlightRow(row.rowElement, options.highlightDurationMs);
          }
        } else if (action === 'unselectMatching') {
          if (wasChecked && setCheckboxState(row.checkbox, false)) {
            successfullyUnselected++;
            this.extensionSelectedWeak.delete(row.checkbox.element);
            this.extensionSelectedRefs.delete(row.checkbox);
            this.highlightRow(row.rowElement, options.highlightDurationMs);
          }
        } else if (action === 'invertMatchingSelection') {
          const target = !wasChecked;
          if (setCheckboxState(row.checkbox, target)) {
            if (target) {
              successfullySelected++;
              this.extensionSelectedWeak.add(row.checkbox.element);
              this.extensionSelectedRefs.add(row.checkbox);
            } else {
              successfullyUnselected++;
              this.extensionSelectedWeak.delete(row.checkbox.element);
              this.extensionSelectedRefs.delete(row.checkbox);
            }
            this.highlightRow(row.rowElement, options.highlightDurationMs);
          }
        }

        onProgress?.(i + 1, total);

        if (options.selectionDelayMs > 0 && i < total - 1) {
          await sleep(options.selectionDelayMs);
        }
      }

      // Refresh preview checked states after action
      const refreshedPreviews = evaluation.previews.map((p) => {
        const rowHandle = table.rows[p.rowIndex];
        return {
          ...p,
          isChecked: rowHandle?.checkbox?.isChecked() ?? p.isChecked,
          selectedByExtension: rowHandle?.checkbox
            ? this.extensionSelectedWeak.has(rowHandle.checkbox.element)
            : false,
        };
      });

      return {
        summary: {
          totalSearchItems: evaluation.parseResult.rawCount,
          uniqueSearchItems: evaluation.parseResult.uniqueTerms.length,
          duplicateItems: evaluation.parseResult.duplicates,
          matchedRowCount: evaluation.matchedRows.length,
          matchedTermCount: evaluation.matchedTerms.size,
          successfullySelected,
          successfullyUnselected,
          alreadySelected,
          notFoundItems: evaluation.notFoundItems,
          disabledOrMissingCount,
          totalTableRows: table.rows.length,
          extensionSelectedCount: this.getExtensionSelectedCount(),
          aborted: this.abortRequested,
        },
        previews: refreshedPreviews,
      };
    } finally {
      this.isRunning = false;
    }
  }
}
