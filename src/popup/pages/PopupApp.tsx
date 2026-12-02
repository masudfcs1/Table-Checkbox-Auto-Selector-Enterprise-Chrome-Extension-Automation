import React, { useCallback, useEffect, useState } from 'react';
import type {
  ExtensionSettings,
  MatchMode,
  MatchedRowPreview,
  SavedSearchList,
  SelectionAction,
  SelectionSummary,
} from '@shared/types';
import {
  DEFAULT_SETTINGS,
  deleteSearchList,
  getLastSearchText,
  getSavedSearchLists,
  getSettings,
  saveLastSearchText,
  saveSearchList,
  updateSitePreference,
} from '@shared/utils/storage';
import { useTabConnection } from '../hooks/useTabConnection';
import { Header } from '../components/Header';
import { WebsiteStatusCard } from '../components/WebsiteStatusCard';
import { TableSelectorCard } from '../components/TableSelectorCard';
import { SearchInputCard } from '../components/SearchInputCard';
import { MatchingControlsCard } from '../components/MatchingControlsCard';
import { ActionButtonsCard } from '../components/ActionButtonsCard';
import { PreviewResultsCard } from '../components/PreviewResultsCard';
import { StatisticsCard } from '../components/StatisticsCard';

export const PopupApp: React.FC = () => {
  const {
    state,
    progress,
    connectAndScan,
    rescanTables,
    highlightTable,
    runSelectionAction,
    stopSelection,
  } = useTabConnection();

  const [settings, setSettings] = useState<ExtensionSettings>(DEFAULT_SETTINGS);
  const [queryText, setQueryText] = useState('');
  const [selectedTableId, setSelectedTableId] = useState('');
  const [matchMode, setMatchMode] = useState<MatchMode>('exact');
  const [caseSensitive, setCaseSensitive] = useState(false);
  const [columnIndex, setColumnIndex] = useState<number | 'all'>('all');

  const [savedLists, setSavedLists] = useState<SavedSearchList[]>([]);
  const [showSavedLists, setShowSavedLists] = useState(false);

  const [previews, setPreviews] = useState<MatchedRowPreview[]>([]);
  const [summary, setSummary] = useState<SelectionSummary | null>(null);

  // Load settings, last search, and saved lists
  useEffect(() => {
    (async () => {
      const [loadedSettings, lists, lastSearch] = await Promise.all([
        getSettings(),
        getSavedSearchLists(),
        getLastSearchText(),
      ]);
      setSettings(loadedSettings);
      setSavedLists(lists);
      setMatchMode(loadedSettings.defaultMatchMode);
      setCaseSensitive(loadedSettings.defaultCaseSensitive);
      if (loadedSettings.rememberLastSearch && lastSearch) {
        setQueryText(lastSearch);
      }
    })();
  }, []);

  // Apply site-specific preferences when hostname resolves
  useEffect(() => {
    if (!state.hostname) return;
    const pref = settings.sitePreferences[state.hostname];
    if (pref) {
      if (pref.matchMode) setMatchMode(pref.matchMode);
      if (pref.caseSensitive !== undefined) setCaseSensitive(pref.caseSensitive);
      if (pref.columnIndex !== undefined) setColumnIndex(pref.columnIndex);
    }
  }, [state.hostname, settings.sitePreferences]);

  // Select first table automatically when tables are detected
  useEffect(() => {
    if (
      state.tables.length > 0 &&
      !state.tables.some((t) => t.id === selectedTableId)
    ) {
      setSelectedTableId(state.tables[0].id);
    }
  }, [state.tables, selectedTableId]);

  const handleQueryChange = useCallback(
    (text: string) => {
      setQueryText(text);
      if (settings.rememberLastSearch) {
        saveLastSearchText(text).catch(() => {});
      }
    },
    [settings.rememberLastSearch]
  );

  const activeTable =
    state.tables.find((t) => t.id === selectedTableId) ?? state.tables[0];

  const handleRunAction = useCallback(
    async (action: SelectionAction) => {
      const tableId = activeTable?.id ?? 'stcs-table-0';
      const siteDelay = state.hostname
        ? settings.sitePreferences[state.hostname]?.selectionDelayMs
        : undefined;

      const result = await runSelectionAction(action, {
        queryText,
        tableId,
        matchMode,
        caseSensitive,
        columnIndex,
        selectionDelayMs: siteDelay ?? settings.selectionDelayMs,
        highlightDurationMs: settings.highlightDurationMs,
      });

      if (result) {
        setSummary(result.summary);
        setPreviews(result.previews);
      }
    },
    [
      activeTable?.id,
      state.hostname,
      settings,
      runSelectionAction,
      queryText,
      matchMode,
      caseSensitive,
      columnIndex,
    ]
  );

  // Popup keyboard shortcuts: Ctrl+Enter -> Preview, Ctrl+Shift+Enter -> Select
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        if (!state.connected || state.tables.length === 0 || !queryText.trim()) return;
        handleRunAction(e.shiftKey ? 'selectMatching' : 'preview');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [state.connected, state.tables.length, queryText, handleRunAction]);

  const handleSaveSitePref = async () => {
    if (!state.hostname) return;
    const updated = await updateSitePreference(state.hostname, {
      matchMode,
      caseSensitive,
      columnIndex,
    });
    setSettings(updated);
  };

  const handleSaveList = async (name: string) => {
    const updated = await saveSearchList(name, queryText);
    setSavedLists(updated);
  };

  const handleDeleteList = async (id: string) => {
    const updated = await deleteSearchList(id);
    setSavedLists(updated);
  };

  const openOptionsPage = () => {
    if (chrome.runtime?.openOptionsPage) {
      chrome.runtime.openOptionsPage();
    } else {
      window.open('../options/index.html', '_blank');
    }
  };

  const isActionDisabled = !state.connected || state.tables.length === 0;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <Header
        onOpenSettings={openOptionsPage}
        onToggleSavedLists={() => setShowSavedLists((v) => !v)}
        savedListsOpen={showSavedLists}
        savedCount={savedLists.length}
      />

      <main className="p-3 space-y-2.5 flex-1">
        <WebsiteStatusCard
          hostname={state.hostname}
          connected={state.connected}
          observerActive={state.observerActive}
          loading={state.loading}
          error={state.error}
          hasSitePref={Boolean(state.hostname && settings.sitePreferences[state.hostname])}
          onSaveSitePref={handleSaveSitePref}
          onReconnect={connectAndScan}
        />

        <TableSelectorCard
          tables={state.tables}
          selectedTableId={selectedTableId}
          onSelectTable={(id) => {
            setSelectedTableId(id);
            setColumnIndex('all');
          }}
          onRescan={rescanTables}
          onHighlightTable={highlightTable}
          disabled={!state.connected}
        />

        <SearchInputCard
          queryText={queryText}
          onChangeQuery={handleQueryChange}
          caseSensitive={caseSensitive}
          savedLists={savedLists}
          showSavedLists={showSavedLists}
          onCloseSavedLists={() => setShowSavedLists(false)}
          onSaveList={handleSaveList}
          onLoadList={(itemsText) => handleQueryChange(itemsText)}
          onDeleteList={handleDeleteList}
        />

        <MatchingControlsCard
          matchMode={matchMode}
          onChangeMatchMode={setMatchMode}
          caseSensitive={caseSensitive}
          onToggleCaseSensitive={() => setCaseSensitive((v) => !v)}
          columnIndex={columnIndex}
          onChangeColumnIndex={setColumnIndex}
          columns={activeTable?.columns ?? []}
        />

        <ActionButtonsCard
          disabled={isActionDisabled}
          hasQuery={queryText.trim().length > 0}
          progress={progress}
          onRunAction={handleRunAction}
          onStop={stopSelection}
        />

        <PreviewResultsCard
          previews={previews}
          notFoundItems={summary?.notFoundItems ?? []}
          hostname={state.hostname}
        />

        <StatisticsCard summary={summary} />
      </main>

      <footer className="px-4 py-2 border-t border-slate-200 bg-white text-[10px] text-slate-400 flex items-center justify-between">
        <span>100% Local Processing • Zero Telemetry</span>
        <span>Ctrl+Enter: Preview • Ctrl+Shift+Enter: Select</span>
      </footer>
    </div>
  );
};
