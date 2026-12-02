import { useCallback, useEffect, useState } from 'react';
import type {
  ContentMessage,
  ContentResponse,
  DetectedTableInfo,
  MatchSearchOptions,
  MatchedRowPreview,
  SelectionAction,
  SelectionProgress,
  SelectionSummary,
} from '@shared/types';

export interface TabConnectionState {
  tabId: number | null;
  url: string;
  hostname: string;
  connected: boolean;
  error: string | null;
  tables: DetectedTableInfo[];
  observerActive: boolean;
  lastMutationAt: number | null;
  loading: boolean;
}

export function useTabConnection() {
  const [state, setState] = useState<TabConnectionState>({
    tabId: null,
    url: '',
    hostname: '',
    connected: false,
    error: null,
    tables: [],
    observerActive: false,
    lastMutationAt: null,
    loading: true,
  });

  const [progress, setProgress] = useState<SelectionProgress>({
    processed: 0,
    total: 0,
    running: false,
  });

  const sendToTab = useCallback(
    async <T,>(tabId: number, message: ContentMessage): Promise<ContentResponse<T>> => {
      return chrome.tabs.sendMessage(tabId, message) as Promise<ContentResponse<T>>;
    },
    []
  );

  const connectAndScan = useCallback(async () => {
    setState((prev) => ({ ...prev, loading: true, error: null }));
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (!tab?.id || !tab.url) {
        setState((prev) => ({
          ...prev,
          loading: false,
          connected: false,
          error: 'No active browser tab found.',
        }));
        return;
      }

      if (
        tab.url.startsWith('chrome://') ||
        tab.url.startsWith('edge://') ||
        tab.url.startsWith('chrome-extension://')
      ) {
        setState((prev) => ({
          ...prev,
          tabId: tab.id ?? null,
          url: tab.url ?? '',
          hostname: 'Restricted Browser Page',
          loading: false,
          connected: false,
          error: 'Extensions cannot access internal browser pages.',
        }));
        return;
      }

      let hostname = '';
      try {
        hostname = new URL(tab.url).hostname;
      } catch {
        hostname = tab.url;
      }

      const ensureResp = (await chrome.runtime.sendMessage({
        type: 'ENSURE_CONTENT_SCRIPT',
        tabId: tab.id,
      })) as { ok: boolean };

      if (!ensureResp?.ok) {
        setState((prev) => ({
          ...prev,
          tabId: tab.id ?? null,
          url: tab.url ?? '',
          hostname,
          loading: false,
          connected: false,
          error: 'Could not attach to this page. Try refreshing the tab.',
        }));
        return;
      }

      const resp = await sendToTab<{
        tables: DetectedTableInfo[];
        observerActive: boolean;
        lastMutationAt: number | null;
      }>(tab.id, { type: 'GET_STATE' });

      if (resp?.ok) {
        const detectResp = await sendToTab<DetectedTableInfo[]>(tab.id, {
          type: 'DETECT_TABLES',
        });
        setState({
          tabId: tab.id,
          url: tab.url,
          hostname,
          connected: true,
          error: null,
          tables: detectResp.ok ? detectResp.data : resp.data.tables,
          observerActive: resp.data.observerActive,
          lastMutationAt: resp.data.lastMutationAt,
          loading: false,
        });
      } else {
        setState((prev) => ({
          ...prev,
          tabId: tab.id ?? null,
          url: tab.url ?? '',
          hostname,
          loading: false,
          connected: false,
          error: resp?.error ?? 'Failed to read page state.',
        }));
      }
    } catch (err) {
      setState((prev) => ({
        ...prev,
        loading: false,
        connected: false,
        error: err instanceof Error ? err.message : 'Connection failed.',
      }));
    }
  }, [sendToTab]);

  useEffect(() => {
    connectAndScan();

    const listener = (message: {
      type?: string;
      tables?: DetectedTableInfo[];
      lastMutationAt?: number | null;
      progress?: SelectionProgress;
    }) => {
      if (message?.type === 'TABLES_UPDATED' && message.tables) {
        setState((prev) => ({
          ...prev,
          tables: message.tables ?? prev.tables,
          lastMutationAt: message.lastMutationAt ?? prev.lastMutationAt,
        }));
      } else if (message?.type === 'SELECTION_PROGRESS' && message.progress) {
        setProgress(message.progress);
      }
    };

    chrome.runtime.onMessage.addListener(listener);
    return () => {
      chrome.runtime.onMessage.removeListener(listener);
    };
  }, [connectAndScan]);

  const rescanTables = useCallback(async () => {
    if (!state.tabId) return;
    const resp = await sendToTab<DetectedTableInfo[]>(state.tabId, {
      type: 'DETECT_TABLES',
    });
    if (resp.ok) {
      setState((prev) => ({ ...prev, tables: resp.data }));
    }
  }, [state.tabId, sendToTab]);

  const highlightTable = useCallback(
    async (tableId: string) => {
      if (!state.tabId) return;
      await sendToTab(state.tabId, { type: 'HIGHLIGHT_TABLE', tableId });
    },
    [state.tabId, sendToTab]
  );

  const runSelectionAction = useCallback(
    async (
      action: SelectionAction,
      options: MatchSearchOptions
    ): Promise<{ summary: SelectionSummary; previews: MatchedRowPreview[] } | null> => {
      if (!state.tabId) return null;
      setProgress({ processed: 0, total: 1, running: true });
      try {
        const resp = await sendToTab<{
          summary: SelectionSummary;
          previews: MatchedRowPreview[];
        }>(state.tabId, {
          type: 'RUN_SELECTION',
          action,
          options,
        });
        if (!resp.ok) {
          setState((prev) => ({ ...prev, error: resp.error }));
          return null;
        }
        return resp.data;
      } finally {
        setProgress((prev) => ({ ...prev, running: false }));
      }
    },
    [state.tabId, sendToTab]
  );

  const stopSelection = useCallback(async () => {
    if (!state.tabId) return;
    await sendToTab(state.tabId, { type: 'STOP_SELECTION' });
    setProgress((prev) => ({ ...prev, running: false }));
  }, [state.tabId, sendToTab]);

  return {
    state,
    progress,
    connectAndScan,
    rescanTables,
    highlightTable,
    runSelectionAction,
    stopSelection,
  };
}
