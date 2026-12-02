import React from 'react';
import { Globe, Activity, AlertCircle, RefreshCw, BookmarkCheck } from 'lucide-react';

interface WebsiteStatusCardProps {
  hostname: string;
  connected: boolean;
  observerActive: boolean;
  loading: boolean;
  error: string | null;
  hasSitePref: boolean;
  onSaveSitePref: () => void;
  onReconnect: () => void;
}

export const WebsiteStatusCard: React.FC<WebsiteStatusCardProps> = ({
  hostname,
  connected,
  observerActive,
  loading,
  error,
  hasSitePref,
  onSaveSitePref,
  onReconnect,
}) => {
  return (
    <section className="bg-white rounded-xl border border-slate-200 p-3 shadow-sm">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div
            className={`p-1.5 rounded-lg ${
              connected
                ? 'bg-emerald-50 text-emerald-600'
                : 'bg-amber-50 text-amber-600'
            }`}
          >
            <Globe className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-semibold text-slate-800 truncate">
                {hostname || 'Detecting site...'}
              </span>
              <span
                className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-medium ${
                  connected
                    ? 'bg-emerald-100 text-emerald-700'
                    : 'bg-rose-100 text-rose-700'
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    connected ? 'bg-emerald-500 animate-pulse' : 'bg-rose-500'
                  }`}
                />
                {loading ? 'Connecting' : connected ? 'Ready' : 'Disconnected'}
              </span>
            </div>
            <div className="flex items-center gap-2 mt-0.5 text-[11px] text-slate-500">
              <span className="inline-flex items-center gap-1">
                <Activity className="w-3 h-3 text-indigo-500" />
                Observer: {observerActive ? 'Live' : 'Paused'}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {connected && hostname && (
            <button
              type="button"
              onClick={onSaveSitePref}
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium border transition ${
                hasSitePref
                  ? 'bg-indigo-50 border-indigo-200 text-indigo-700'
                  : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
              }`}
              title="Save current matching & column preferences for this website"
            >
              <BookmarkCheck className="w-3 h-3" />
              {hasSitePref ? 'Site Saved' : 'Save Site'}
            </button>
          )}
          <button
            type="button"
            onClick={onReconnect}
            className="p-1.5 rounded-md border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-600 transition"
            title="Refresh Connection"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {error && (
        <div className="mt-2 flex items-start gap-1.5 rounded-lg bg-rose-50 border border-rose-200 px-2.5 py-2 text-[11px] text-rose-700">
          <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}
    </section>
  );
};
