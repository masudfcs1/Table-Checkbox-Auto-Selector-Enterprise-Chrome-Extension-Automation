import React from 'react';
import { Sliders, Columns3 } from 'lucide-react';
import type { MatchMode, TableColumnInfo } from '@shared/types';

interface MatchingControlsCardProps {
  matchMode: MatchMode;
  onChangeMatchMode: (mode: MatchMode) => void;
  caseSensitive: boolean;
  onToggleCaseSensitive: () => void;
  columnIndex: number | 'all';
  onChangeColumnIndex: (col: number | 'all') => void;
  columns: TableColumnInfo[];
}

const MATCH_MODES: { value: MatchMode; label: string }[] = [
  { value: 'exact', label: 'Exact' },
  { value: 'contains', label: 'Contains' },
  { value: 'startsWith', label: 'Starts With' },
  { value: 'endsWith', label: 'Ends With' },
];

export const MatchingControlsCard: React.FC<MatchingControlsCardProps> = ({
  matchMode,
  onChangeMatchMode,
  caseSensitive,
  onToggleCaseSensitive,
  columnIndex,
  onChangeColumnIndex,
  columns,
}) => {
  return (
    <section className="bg-white rounded-xl border border-slate-200 p-3 shadow-sm space-y-3">
      {/* Matching Mode */}
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <div className="flex items-center gap-1.5">
            <Sliders className="w-4 h-4 text-indigo-600" />
            <h2 className="text-xs font-semibold text-slate-800">Matching Mode</h2>
          </div>

          <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={caseSensitive}
              onChange={onToggleCaseSensitive}
              className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 w-3.5 h-3.5"
            />
            <span className="text-[11px] font-medium text-slate-700">
              Case Sensitive
            </span>
          </label>
        </div>

        <div className="grid grid-cols-4 gap-1 bg-slate-100 p-1 rounded-lg">
          {MATCH_MODES.map((m) => {
            const active = matchMode === m.value;
            return (
              <button
                key={m.value}
                type="button"
                onClick={() => onChangeMatchMode(m.value)}
                className={`py-1 px-1.5 rounded-md text-[11px] font-medium transition ${
                  active
                    ? 'bg-white text-indigo-700 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {m.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Table Column Selector */}
      <div>
        <div className="flex items-center gap-1.5 mb-1.5">
          <Columns3 className="w-4 h-4 text-indigo-600" />
          <h2 className="text-xs font-semibold text-slate-800">
            Table Column Selector
          </h2>
        </div>

        <select
          value={columnIndex === 'all' ? 'all' : String(columnIndex)}
          onChange={(e) => {
            const val = e.target.value;
            onChangeColumnIndex(val === 'all' ? 'all' : Number(val));
          }}
          aria-label="Target Table Column"
          className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
        >
          <option value="all">Match Multiple Columns (All Columns)</option>
          {columns.map((col) => (
            <option key={col.index} value={String(col.index)}>
              Column {col.index + 1}: {col.label}
            </option>
          ))}
        </select>
      </div>
    </section>
  );
};
