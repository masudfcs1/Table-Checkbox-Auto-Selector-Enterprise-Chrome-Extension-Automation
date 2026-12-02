import React from 'react';
import { Table2, RefreshCw, Eye } from 'lucide-react';
import type { DetectedTableInfo } from '@shared/types';

interface TableSelectorCardProps {
  tables: DetectedTableInfo[];
  selectedTableId: string;
  onSelectTable: (tableId: string) => void;
  onRescan: () => void;
  onHighlightTable: (tableId: string) => void;
  disabled: boolean;
}

export const TableSelectorCard: React.FC<TableSelectorCardProps> = ({
  tables,
  selectedTableId,
  onSelectTable,
  onRescan,
  onHighlightTable,
  disabled,
}) => {
  const activeTable = tables.find((t) => t.id === selectedTableId) ?? tables[0];

  return (
    <section className="bg-white rounded-xl border border-slate-200 p-3 shadow-sm">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-1.5">
          <Table2 className="w-4 h-4 text-indigo-600" />
          <h2 className="text-xs font-semibold text-slate-800">
            Detected Tables ({tables.length})
          </h2>
        </div>

        <div className="flex items-center gap-1">
          {activeTable && (
            <button
              type="button"
              onClick={() => onHighlightTable(activeTable.id)}
              disabled={disabled}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium bg-indigo-50 text-indigo-700 hover:bg-indigo-100 disabled:opacity-50 transition"
              title="Highlight this table on the page"
            >
              <Eye className="w-3 h-3" />
              Locate
            </button>
          )}
          <button
            type="button"
            onClick={onRescan}
            disabled={disabled}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium bg-slate-100 text-slate-700 hover:bg-slate-200 disabled:opacity-50 transition"
            title="Re-scan page for dynamic or paginated tables"
          >
            <RefreshCw className="w-3 h-3" />
            Rescan
          </button>
        </div>
      </div>

      {tables.length === 0 ? (
        <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 px-3 py-2.5 text-center text-[11px] text-slate-500">
          No tables detected yet. Scroll or navigate to a table view, then click Rescan.
        </div>
      ) : (
        <div className="space-y-1.5">
          <select
            value={activeTable?.id ?? ''}
            onChange={(e) => onSelectTable(e.target.value)}
            disabled={disabled}
            aria-label="Select Detected Table"
            className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          >
            {tables.map((table) => (
              <option key={table.id} value={table.id}>
                {table.label} — {table.selectableRowCount}/{table.rowCount} selectable
                {table.frameInfo?.isIframe ? ' [iframe]' : ''}
              </option>
            ))}
          </select>

          {activeTable && (
            <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
              <span className="px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 font-medium">
                {activeTable.kind}
              </span>
              <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700">
                {activeTable.rowCount} rows
              </span>
              <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 font-medium">
                {activeTable.selectableRowCount} checkboxes
              </span>
              {activeTable.hasHeaderCheckbox && (
                <span className="px-1.5 py-0.5 rounded bg-amber-50 text-amber-700">
                  Header checkbox ignored
                </span>
              )}
              {activeTable.frameInfo?.isIframe && (
                <span className="px-1.5 py-0.5 rounded bg-purple-50 text-purple-700">
                  Inside iframe
                </span>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
};
