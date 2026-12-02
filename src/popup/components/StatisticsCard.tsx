import React from 'react';
import { BarChart3 } from 'lucide-react';
import type { SelectionSummary } from '@shared/types';

interface StatisticsCardProps {
  summary: SelectionSummary | null;
}

export const StatisticsCard: React.FC<StatisticsCardProps> = ({ summary }) => {
  if (!summary) return null;

  const stats = [
    {
      label: 'Search Items',
      value: summary.uniqueSearchItems,
      color: 'text-slate-800 bg-slate-50 border-slate-200',
    },
    {
      label: 'Matched Items',
      value: summary.matchedTermCount,
      color: 'text-indigo-700 bg-indigo-50 border-indigo-200',
    },
    {
      label: 'Newly Selected',
      value: summary.successfullySelected,
      color: 'text-emerald-700 bg-emerald-50 border-emerald-200',
    },
    {
      label: 'Already Selected',
      value: summary.alreadySelected,
      color: 'text-blue-700 bg-blue-50 border-blue-200',
    },
    {
      label: 'Not Found',
      value: summary.notFoundItems.length,
      color: 'text-rose-700 bg-rose-50 border-rose-200',
    },
    {
      label: 'Duplicates',
      value: summary.duplicateItems.length,
      color: 'text-amber-700 bg-amber-50 border-amber-200',
    },
    {
      label: 'Table Rows',
      value: summary.totalTableRows,
      color: 'text-slate-700 bg-slate-50 border-slate-200',
    },
    {
      label: 'Ext. Tracked',
      value: summary.extensionSelectedCount,
      color: 'text-purple-700 bg-purple-50 border-purple-200',
    },
  ];

  return (
    <section className="bg-white rounded-xl border border-slate-200 p-3 shadow-sm">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-1.5">
          <BarChart3 className="w-4 h-4 text-indigo-600" />
          <h2 className="text-xs font-semibold text-slate-800">
            Selection Statistics
          </h2>
        </div>
        {summary.aborted && (
          <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-rose-100 text-rose-700">
            Stopped Early
          </span>
        )}
      </div>

      <div className="grid grid-cols-4 gap-1.5">
        {stats.map((s) => (
          <div
            key={s.label}
            className={`rounded-lg border px-2 py-1.5 text-center ${s.color}`}
          >
            <div className="text-sm font-bold leading-tight">{s.value}</div>
            <div className="text-[10px] opacity-80 leading-tight mt-0.5">
              {s.label}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};
