import React, { useMemo, useState } from 'react';
import { Search, Trash2, Save, FolderOpen, X } from 'lucide-react';
import type { SavedSearchList } from '@shared/types';
import { parseSearchInput } from '@shared/utils/searchParser';

interface SearchInputCardProps {
  queryText: string;
  onChangeQuery: (text: string) => void;
  caseSensitive: boolean;
  savedLists: SavedSearchList[];
  showSavedLists: boolean;
  onCloseSavedLists: () => void;
  onSaveList: (name: string) => void;
  onLoadList: (itemsText: string) => void;
  onDeleteList: (id: string) => void;
}

export const SearchInputCard: React.FC<SearchInputCardProps> = ({
  queryText,
  onChangeQuery,
  caseSensitive,
  savedLists,
  showSavedLists,
  onCloseSavedLists,
  onSaveList,
  onLoadList,
  onDeleteList,
}) => {
  const [listName, setListName] = useState('');
  const [savingMode, setSavingMode] = useState(false);

  const parsed = useMemo(
    () => parseSearchInput(queryText, caseSensitive),
    [queryText, caseSensitive]
  );

  const handleSave = () => {
    if (!listName.trim() || !queryText.trim()) return;
    onSaveList(listName.trim());
    setListName('');
    setSavingMode(false);
  };

  return (
    <section className="bg-white rounded-xl border border-slate-200 p-3 shadow-sm space-y-2">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <Search className="w-4 h-4 text-indigo-600" />
          <h2 className="text-xs font-semibold text-slate-800">
            Search Items (IDs, Names, SKUs)
          </h2>
        </div>

        <div className="flex items-center gap-1">
          {queryText.trim().length > 0 && (
            <>
              <button
                type="button"
                onClick={() => setSavingMode((v) => !v)}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium bg-indigo-50 text-indigo-700 hover:bg-indigo-100 transition"
              >
                <Save className="w-3 h-3" />
                Save
              </button>
              <button
                type="button"
                onClick={() => onChangeQuery('')}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium bg-slate-100 text-slate-600 hover:bg-slate-200 transition"
              >
                <Trash2 className="w-3 h-3" />
                Clear
              </button>
            </>
          )}
        </div>
      </div>

      {savingMode && (
        <div className="flex items-center gap-1.5 bg-indigo-50/70 border border-indigo-200 rounded-lg p-1.5">
          <input
            type="text"
            value={listName}
            onChange={(e) => setListName(e.target.value)}
            placeholder="List name (e.g. Daily Orders)"
            className="flex-1 rounded border border-indigo-200 bg-white px-2 py-1 text-xs focus:outline-none focus:border-indigo-500"
            onKeyDown={(e) => e.key === 'Enter' && handleSave()}
          />
          <button
            type="button"
            onClick={handleSave}
            className="px-2.5 py-1 rounded bg-indigo-600 text-white text-xs font-medium hover:bg-indigo-700"
          >
            Save
          </button>
          <button
            type="button"
            onClick={() => setSavingMode(false)}
            className="p-1 text-slate-500 hover:text-slate-700"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {showSavedLists && (
        <div className="rounded-lg border border-indigo-200 bg-indigo-50/50 p-2 space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-indigo-900 flex items-center gap-1">
              <FolderOpen className="w-3.5 h-3.5" />
              Saved Search Lists
            </span>
            <button
              type="button"
              onClick={onCloseSavedLists}
              className="text-slate-400 hover:text-slate-600"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          {savedLists.length === 0 ? (
            <p className="text-[11px] text-slate-500 py-1">
              No saved lists yet. Paste items and click Save.
            </p>
          ) : (
            <div className="max-h-28 overflow-y-auto space-y-1">
              {savedLists.map((list) => (
                <div
                  key={list.id}
                  className="flex items-center justify-between bg-white rounded border border-slate-200 px-2 py-1"
                >
                  <button
                    type="button"
                    onClick={() => {
                      onLoadList(list.itemsText);
                      onCloseSavedLists();
                    }}
                    className="text-left flex-1 text-xs font-medium text-slate-700 hover:text-indigo-600 truncate"
                  >
                    {list.name}
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteList(list.id)}
                    className="p-1 text-slate-400 hover:text-rose-600"
                    title="Delete saved list"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <textarea
        value={queryText}
        onChange={(e) => onChangeQuery(e.target.value)}
        rows={4}
        placeholder={'Paste item IDs or names (one per line or comma-separated):\nITEM-1001\nITEM-1005, ITEM-1010\nITEM-1025'}
        className="w-full rounded-lg border border-slate-300 bg-slate-50/50 px-2.5 py-2 text-xs font-mono text-slate-800 placeholder:text-slate-400 focus:bg-white focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 resize-y"
      />

      <div className="flex items-center justify-between text-[11px] text-slate-500">
        <span>
          <strong className="text-slate-700">{parsed.uniqueTerms.length}</strong>{' '}
          unique items ({parsed.rawCount} total)
        </span>
        {parsed.duplicates.length > 0 && (
          <span className="px-1.5 py-0.5 rounded bg-amber-50 text-amber-700 font-medium">
            {parsed.duplicates.length} duplicate{parsed.duplicates.length > 1 ? 's' : ''} ignored
          </span>
        )}
      </div>
    </section>
  );
};
