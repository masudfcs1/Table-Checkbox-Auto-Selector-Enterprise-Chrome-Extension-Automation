import { describe, expect, it, beforeEach } from 'vitest';
import { detectAllTables } from '@content/table-detector';

describe('detectAllTables', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
  });

  it('detects standard HTML table and ignores header select-all checkbox', () => {
    document.body.innerHTML = `
      <table>
        <thead>
          <tr>
            <th><input type="checkbox" id="select-all" aria-label="Select All" /></th>
            <th>SKU</th>
            <th>Product Name</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td><input type="checkbox" id="cb-1" /></td>
            <td>ITEM-1001</td>
            <td>Widget Alpha</td>
          </tr>
          <tr>
            <td><input type="checkbox" id="cb-2" disabled /></td>
            <td>ITEM-1002</td>
            <td>Widget Beta</td>
          </tr>
          <tr style="display: none">
            <td><input type="checkbox" id="cb-3" /></td>
            <td>ITEM-1003</td>
            <td>Hidden Widget</td>
          </tr>
        </tbody>
      </table>
    `;

    const tables = detectAllTables(document);
    expect(tables).toHaveLength(1);
    const t = tables[0];
    expect(t.info.kind).toBe('html-table');
    expect(t.info.hasHeaderCheckbox).toBe(true);
    expect(t.info.rowCount).toBe(3);
    expect(t.info.selectableRowCount).toBe(2); // cb-1 and cb-3 are enabled; cb-2 is disabled
    expect(t.info.columns.map((c) => c.label)).toEqual([
      'Column 1',
      'SKU',
      'Product Name',
    ]);
    expect(t.rows[0].checkbox?.element.id).toBe('cb-1');
    expect(t.rows[1].checkbox?.isDisabled).toBe(true);
    expect(t.rows[2].isHidden).toBe(true);
  });

  it('detects ARIA grid with role="checkbox" (Material UI / React grid style)', () => {
    document.body.innerHTML = `
      <div role="grid" aria-label="Inventory Grid">
        <div role="row">
          <div role="columnheader"><span role="checkbox" aria-checked="false"></span></div>
          <div role="columnheader">Order ID</div>
          <div role="columnheader">Status</div>
        </div>
        <div role="row">
          <div role="gridcell"><span role="checkbox" aria-checked="false"></span></div>
          <div role="gridcell">ORD-500</div>
          <div role="gridcell">Pending</div>
        </div>
        <div role="row">
          <div role="gridcell"><span role="checkbox" aria-checked="true"></span></div>
          <div role="gridcell">ORD-501</div>
          <div role="gridcell">Shipped</div>
        </div>
      </div>
    `;

    const tables = detectAllTables(document);
    expect(tables).toHaveLength(1);
    const t = tables[0];
    expect(t.info.kind).toBe('aria-grid');
    expect(t.info.label).toBe('Inventory Grid');
    expect(t.info.rowCount).toBe(2);
    expect(t.info.selectableRowCount).toBe(2);
    expect(t.rows[0].checkbox?.isChecked()).toBe(false);
    expect(t.rows[1].checkbox?.isChecked()).toBe(true);
  });

  it('detects div-based data tables', () => {
    document.body.innerHTML = `
      <div class="MuiDataGrid-root" aria-label="MUI Orders">
        <div class="table-row" data-row-id="1">
          <div><input type="checkbox" /></div>
          <div>SKU-900</div>
        </div>
      </div>
    `;

    const tables = detectAllTables(document);
    expect(tables).toHaveLength(1);
    expect(tables[0].info.kind).toBe('div-table');
    expect(tables[0].rows[0].cellTexts).toContain('SKU-900');
  });
});
