import React from 'react';
import {
  Eye,
  CheckSquare,
  CheckCheck,
  Square,
  RefreshCcw,
  Eraser,
  OctagonX,
} from 'lucide-react';
import type { SelectionAction, SelectionProgress } from '@shared/types';

interface ActionButtonsCardProps {
  disabled: boolean;
  hasQuery: boolean;
  progress: SelectionProgress;
  onRunAction: (action: SelectionAction) => void;
  onStop: () => void;
}

export const ActionButtonsCard: React.FC<ActionButtonsCardProps> = ({
  disabled,
  hasQuery,
  progress,
  onRunAction,
  onStop,
}) => {
  const isRunning = progress.running;
  const pct =
    progress.total > 0
      ? Math.min(100, Math.round((progress.processed / progress.total) * 100))
      : 0;

  return (
    <section className="bg-white rounded-xl border border-slate-200 p-3 shadow-sm space-y-2.5">
      <div className="flex items-center justify-between">
        <h2 className="text-xs font-semibold text-slate-800">
          Selection Actions
        </h2>
        {isRunning && (
          <button
            type="button"
            onClick={onStop}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold bg-rose-600 text-white hover:bg-rose-700 shadow-sm transition animate-pulse"
          >
            <OctagonX className="w-3.5 h-3.5" />
            Stop Selection
          </button>
        )}
      </div>

      {/* Primary Workflow Buttons */}
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          disabled={disabled || !hasQuery || isRunning}
          onClick={() => onRunAction('preview')}
          className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200 hover:bg-indigo-100 disabled:opacity-50 disabled:cursor-not-allowed transition"
        >
          <Eye className="w-3.5 h-3.5" />
          Preview Matches
        </button>

        <button
          type="button"
          disabled={disabled || !hasQuery || isRunning}
          onClick={() => onRunAction('selectMatching')}
          className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-700 shadow-sm disabled:opacity-50 disabled:cursor-not-allowed transition"
        >
          <CheckSquare className="w-3.5 h-3.5" />
          Select Matching
        </button>
      </div>

      {/* Secondary Management Buttons */}
      <div className="grid grid-cols-2 gap-1.5">
        <button
          type="button"
          disabled={disabled || !hasQuery || isRunning}
          onClick={() => onRunAction('selectAllMatching')}
          className="inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg text-[11px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 disabled:opacity-50 transition"
        >
          <CheckCheck className="w-3.5 h-3.5" />
          Select All Matching
        </button>

        <button
          type="button"
          disabled={disabled || !hasQuery || isRunning}
          onClick={() => onRunAction('unselectMatching')}
          className="inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg text-[11px] font-medium bg-slate-100 text-slate-700 border border-slate-200 hover:bg-slate-200 disabled:opacity-50 transition"
        >
          <Square className="w-3.5 h-3.5" />
          Unselect Matching
        </button>

        <button
          type="button"
          disabled={disabled || !hasQuery || isRunning}
          onClick={() => onRunAction('invertMatchingSelection')}
          className="inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg text-[11px] font-medium bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100 disabled:opacity-50 transition"
        >
          <RefreshCcw className="w-3.5 h-3.5" />
          Invert Matching
        </button>

        <button
          type="button"
          disabled={disabled || isRunning}
          onClick={() => onRunAction('clearExtensionSelection')}
          className="inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg text-[11px] font-medium bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100 disabled:opacity-50 transition"
        >
          <Eraser className="w-3.5 h-3.5" />
          Clear Ext Selection
        </button>
      </div>

      {/* Progress Indicator */}
      {(isRunning || progress.total > 0) && (
        <div className="pt-1">
          <div className="flex items-center justify-between text-[11px] text-slate-600 mb-1">
            <span>{isRunning ? 'Applying selection...' : 'Last run complete'}</span>
            <span className="font-mono font-medium">
              {progress.processed}/{progress.total} ({pct}%)
            </span>
          </div>
          <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-200 ${
                isRunning ? 'bg-indigo-600' : 'bg-emerald-500'
              }`}
              style={{ width: `${isRunning ? pct : 100}%` }}
            />
          </div>
        </div>
      )}
    </section>
  );
};
