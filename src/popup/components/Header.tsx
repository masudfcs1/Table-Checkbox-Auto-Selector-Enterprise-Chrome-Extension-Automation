import React from 'react';
import { CheckSquare, Settings, Bookmark } from 'lucide-react';

interface HeaderProps {
  onOpenSettings: () => void;
  onToggleSavedLists: () => void;
  savedListsOpen: boolean;
  savedCount: number;
}

export const Header: React.FC<HeaderProps> = ({
  onOpenSettings,
  onToggleSavedLists,
  savedListsOpen,
  savedCount,
}) => {
  return (
    <header className="bg-gradient-to-r from-indigo-600 via-brand-600 to-blue-600 text-white px-4 py-3 shadow-md sticky top-0 z-20">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="bg-white/15 backdrop-blur-sm p-1.5 rounded-lg border border-white/20">
            <CheckSquare className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-sm font-bold tracking-tight leading-tight">
              Smart Checkbox Selector
            </h1>
            <p className="text-[11px] text-indigo-100 leading-tight">
              Enterprise Table Auto-Selector
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onToggleSavedLists}
            className={`flex items-center gap-1 px-2 py-1.5 rounded-lg text-xs font-medium transition ${
              savedListsOpen
                ? 'bg-white text-indigo-700 shadow-sm'
                : 'bg-white/15 hover:bg-white/25 text-white'
            }`}
            title="Saved Search Lists"
          >
            <Bookmark className="w-3.5 h-3.5" />
            <span>Lists</span>
            {savedCount > 0 && (
              <span
                className={`px-1.5 py-0.2 rounded-full text-[10px] font-semibold ${
                  savedListsOpen
                    ? 'bg-indigo-100 text-indigo-700'
                    : 'bg-white/20 text-white'
                }`}
              >
                {savedCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            className="p-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white transition"
            title="Extension Settings"
            aria-label="Open Settings"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
};
