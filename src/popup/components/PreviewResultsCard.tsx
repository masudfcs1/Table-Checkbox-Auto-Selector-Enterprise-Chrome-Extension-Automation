import React, { useState } from 'react';
import {
  CheckCircle2,
  AlertTriangle,
  Download,
  ChevronDown,
  ChevronUp,
  Ban,
} from 'lucide-react';
import type { MatchedRowPreview } from '@shared/types';
import { exportUnmatchedItems } from '@shared/utils/exportUtils';

interface PreviewResultsCardProps {
  previews: MatchedRowPreview[];
  notFoundItems: string[];
  hostname: string;
}

export const PreviewResultsCard: React.FC<PreviewResultsCardProps> = ({
  previews,
  notFoundItems,
  hostname,
}) => {
  const [tab, setTab] = useState<'matched' | 'unmatched'>('matched');
  const [collapsed, setCollapsed] = useState(false);

  if (previews.length === 0 && notFoundItems.length === 0) {
    return null;
  }

  return (
    <section className="bg-white rounded-xl border border-slate-200 p-3 shadow-sm">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setTab('matched')}
            className={`px-2 py-1 rounded-md text-[11px] font-semibold transition ${
              tab === 'matched'
                ? 'bg-indigo-100 text-indigo-800'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            Matched ({previews.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('unmatched')}
            className={`px-2 py-1 rounded-md text-[11px] font-semibold transition ${
              tab === 'unmatched'
                ? 'bg-rose-100 text-rose-800'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            Not Found ({notFoundItems.length})
          </button>
        </div>

        <button
          type="button"
          onClick={() => setCollapsed((c) => !c)}
          className="p-1 text-slate-400 hover:text-slate-600"
          aria-label="Toggle preview"
        >
          {collapsed ? (
            <ChevronDown className="w-4 h-4" />
          ) : (
            <ChevronUp className="w-4 h-4" />
          )}
        </button>
      </div>

      {!collapsed && (
        <div className="mt-2">
          {tab === 'matched' ? (
            previews.length === 0 ? (
              <p className="text-[11px] text-slate-500 py-2 text-center">
                No matching rows found in the selected table.
              </p>
            ) : (
              <div className="max-h-40 overflow-y-auto divide-y divide-slate-100 border border-slate-100 rounded-lg">
                {previews.map((row) => (
                  <div
                    key={`${row.rowIndex}-${row.matchedTerm}`}
                    className="flex items-center justify-between gap-2 px-2.5 py-1.5 text-[11px] hover:bg-slate-50"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono font-semibold text-indigo-700">
                          {row.matchedTerm}
                        </span>
                        <span className="text-[10px] text-slate-400">
                          Row #{row.rowIndex + 1}
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-500 truncate">
                        {row.rowSummary}
                      </p>
                    </div>

                    <div className="shrink-0">
                      {!row.hasCheckbox ? (
                        <span className="inline-flex items-center gap-0.5 text-[10px] text-amber-600 font-medium">
                          <AlertTriangle className="w-3 h-3" />
                          No Box
                        </span>
                      ) : row.isDisabled ? (
                        <span className="inline-flex items-center gap-0.5 text-[10px] text-slate-400 font-medium">
                          <Ban className="w-3 h-3" />
                          Disabled
                        </span>
                      ) : row.isChecked ? (
                        <span className="inline-flex items-center gap-0.5 text-[10px] text-emerald-600 font-semibold">
                          <CheckCircle2 className="w-3 h-3" />
                          Checked
                        </span>
                      ) : (
                        <span className="text-[10px] text-slate-500">
                          Unchecked
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )
          ) : (
            <div className="space-y-2">
              {notFoundItems.length === 0 ? (
                <p className="text-[11px] text-emerald-600 py-2 text-center font-medium">
                  All search items were matched!
                </p>
              ) : (
                <>
                  <div className="max-h-32 overflow-y-auto bg-rose-50/50 border border-rose-100 rounded-lg p-2 flex flex-wrap gap-1">
                    {notFoundItems.map((item) => (
                      <span
                        key={item}
                        className="px-1.5 py-0.5 rounded bg-white border border-rose-200 text-[11px] font-mono text-rose-700"
                      >
                        {item}
                      </span>
                    ))}
                  </div>
                  <div className="flex items-center justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        exportUnmatchedItems(notFoundItems, 'txt', hostname)
                      }
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium bg-slate-100 text-slate-700 hover:bg-slate-200 transition"
                    >
                      <Download className="w-3 h-3" />
                      Export TXT
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        exportUnmatchedItems(notFoundItems, 'csv', hostname)
                      }
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium bg-slate-100 text-slate-700 hover:bg-slate-200 transition"
                    >
                      <Download className="w-3 h-3" />
                      Export CSV
                    </button>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
};
