import { describe, expect, it, beforeEach, vi } from 'vitest';
import { detectAllTables } from '@content/table-detector';
import { CheckboxManager } from '@content/checkbox-manager';
import type { MatchSearchOptions } from '@shared/types';

function makeOptions(
  overrides: Partial<MatchSearchOptions> = {}
): MatchSearchOptions {
  return {
    queryText: '',
    tableId: 'stcs-table-0',
    matchMode: 'exact',
    caseSensitive: false,
    columnIndex: 'all',
    selectionDelayMs: 0,
    highlightDurationMs: 0,
    ...overrides,
  };
}

describe('Matching Engine & CheckboxManager', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
  });

  it('selects matching rows, preserves existing selections, and clears only extension selections', async () => {
    document.body.innerHTML = `
      <table>
        <thead>
          <tr>
            <th><input type="checkbox" id="hdr" /></th>
            <th>ID</th>
            <th>Name</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td><input type="checkbox" id="r1" /></td>
            <td>ITEM-1001</td>
            <td>Alpha</td>
          </tr>
          <tr>
            <td><input type="checkbox" id="r2" checked /></td>
            <td>ITEM-1002</td>
            <td>Beta</td>
          </tr>
          <tr>
            <td><input type="checkbox" id="r3" checked /></td>
            <td>ITEM-1003</td>
            <td>Gamma (Pre-selected unrelated)</td>
          </tr>
          <tr>
            <td><input type="checkbox" id="r4" /></td>
            <td>ITEM-1004</td>
            <td>Delta</td>
          </tr>
        </tbody>
      </table>
    `;

    const changeSpy = vi.fn();
    document.getElementById('r1')!.addEventListener('change', changeSpy);

    const [table] = detectAllTables(document);
    const manager = new CheckboxManager();

    // 1. Preview should NOT modify checkboxes
    const previewRes = await manager.executeAction(
      table,
      'preview',
      makeOptions({ queryText: 'ITEM-1001\nITEM-1002\nITEM-9999' })
    );
    expect(previewRes.summary.matchedRowCount).toBe(2);
    expect(previewRes.summary.notFoundItems).toEqual(['ITEM-9999']);
    expect((document.getElementById('r1') as HTMLInputElement).checked).toBe(false);

    // 2. Select Matching
    const selectRes = await manager.executeAction(
      table,
      'selectMatching',
      makeOptions({ queryText: 'ITEM-1001\nITEM-1002\nITEM-9999' })
    );
    expect(selectRes.summary.successfullySelected).toBe(1); // r1
    expect(selectRes.summary.alreadySelected).toBe(1); // r2
    expect(selectRes.summary.notFoundItems).toEqual(['ITEM-9999']);
    expect(changeSpy).toHaveBeenCalledTimes(1);
    expect((document.getElementById('r1') as HTMLInputElement).checked).toBe(true);
    expect((document.getElementById('r3') as HTMLInputElement).checked).toBe(true);
    expect((document.getElementById('r4') as HTMLInputElement).checked).toBe(false);
    expect((document.getElementById('hdr') as HTMLInputElement).checked).toBe(false);

    // 3. Clear Extension Selection should uncheck r1 ONLY, preserving r2 and r3
    const clearRes = await manager.executeAction(
      table,
      'clearExtensionSelection',
      makeOptions()
    );
    expect(clearRes.summary.successfullyUnselected).toBe(1);
    expect((document.getElementById('r1') as HTMLInputElement).checked).toBe(false);
    expect((document.getElementById('r2') as HTMLInputElement).checked).toBe(true);
    expect((document.getElementById('r3') as HTMLInputElement).checked).toBe(true);
  });

  it('supports contains, startsWith, endsWith, caseSensitive, and columnIndex', async () => {
    document.body.innerHTML = `
      <table>
        <thead>
          <tr><th>Sel</th><th>SKU</th><th>Notes</th></tr>
        </thead>
        <tbody>
          <tr><td><input type="checkbox" id="a1" /></td><td>PRO-100</td><td>Contains PRO-200</td></tr>
          <tr><td><input type="checkbox" id="a2" /></td><td>PRO-200</td><td>Other</td></tr>
        </tbody>
      </table>
    `;

    const [table] = detectAllTables(document);
    const manager = new CheckboxManager();

    // Target only column 1 (SKU) with startsWith
    const res = await manager.executeAction(
      table,
      'selectMatching',
      makeOptions({
        queryText: 'PRO-2',
        matchMode: 'startsWith',
        columnIndex: 1,
      })
    );
    expect(res.summary.matchedRowCount).toBe(1);
    expect((document.getElementById('a1') as HTMLInputElement).checked).toBe(false);
    expect((document.getElementById('a2') as HTMLInputElement).checked).toBe(true);

    // Invert matching on a1 & a2 using contains "PRO-"
    const inv = await manager.executeAction(
      table,
      'invertMatchingSelection',
      makeOptions({
        queryText: 'PRO-',
        matchMode: 'contains',
        columnIndex: 1,
      })
    );
    expect(inv.summary.successfullySelected).toBe(1); // a1 becomes checked
    expect(inv.summary.successfullyUnselected).toBe(1); // a2 becomes unchecked
    expect((document.getElementById('a1') as HTMLInputElement).checked).toBe(true);
    expect((document.getElementById('a2') as HTMLInputElement).checked).toBe(false);
  });

  it('handles 5,000+ rows efficiently under 500ms', async () => {
    const rowsHtml: string[] = [];
    for (let i = 0; i < 5500; i++) {
      rowsHtml.push(
        `<tr><td><input type="checkbox" id="big-${i}" /></td><td>SKU-${i}</td><td>Product ${i}</td></tr>`
      );
    }
    document.body.innerHTML = `
      <table>
        <thead><tr><th>Sel</th><th>SKU</th><th>Name</th></tr></thead>
        <tbody>${rowsHtml.join('')}</tbody>
      </table>
    `;

    const detectStart = performance.now();
    const [table] = detectAllTables(document);
    const detectElapsed = performance.now() - detectStart;

    const manager = new CheckboxManager();
    const targets = ['SKU-10', 'SKU-2500', 'SKU-5499', 'SKU-NOT-FOUND'].join('\n');

    const matchStart = performance.now();
    const res = await manager.executeAction(
      table,
      'selectMatching',
      makeOptions({ queryText: targets, matchMode: 'exact' })
    );
    const matchElapsed = performance.now() - matchStart;

    expect(table.info.rowCount).toBe(5500);
    expect(res.summary.successfullySelected).toBe(3);
    expect(res.summary.notFoundItems).toEqual(['SKU-NOT-FOUND']);
    expect((document.getElementById('big-10') as HTMLInputElement).checked).toBe(true);
    expect((document.getElementById('big-2500') as HTMLInputElement).checked).toBe(true);
    expect((document.getElementById('big-5499') as HTMLInputElement).checked).toBe(true);
    expect(matchElapsed).toBeLessThan(250);
    expect(detectElapsed).toBeLessThan(5000);
  });

  it('supports stopping selection mid-run when delay is configured', async () => {
    document.body.innerHTML = `
      <table>
        <tbody>
          <tr><td><input type="checkbox" id="s1" /></td><td>ID-1</td></tr>
          <tr><td><input type="checkbox" id="s2" /></td><td>ID-2</td></tr>
          <tr><td><input type="checkbox" id="s3" /></td><td>ID-3</td></tr>
          <tr><td><input type="checkbox" id="s4" /></td><td>ID-4</td></tr>
        </tbody>
      </table>
    `;

    const [table] = detectAllTables(document);
    const manager = new CheckboxManager();

    const promise = manager.executeAction(
      table,
      'selectMatching',
      makeOptions({
        queryText: 'ID-1\nID-2\nID-3\nID-4',
        selectionDelayMs: 50,
      })
    );

    setTimeout(() => manager.stopSelection(), 30);
    const res = await promise;
    expect(res.summary.aborted).toBe(true);
    expect(res.summary.successfullySelected).toBeLessThan(4);
  });
});
