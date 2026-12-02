import type { ContentMessage, MatchSearchOptions, SelectionAction } from '@shared/types';
import { getLastSearchText, getSettings } from '@shared/utils/storage';

async function ensureContentScriptInjected(tabId: number): Promise<boolean> {
  try {
    const ping = await chrome.tabs.sendMessage(tabId, { type: 'PING' } as ContentMessage);
    if (ping?.ok) return true;
  } catch {
    // Not injected yet
  }

  try {
    await chrome.scripting.executeScript({
      target: { tabId },
      files: ['content/content-script.js'],
    });
    return true;
  } catch {
    return false;
  }
}

async function runShortcutAction(action: SelectionAction): Promise<void> {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id || !tab.url || tab.url.startsWith('chrome://') || tab.url.startsWith('edge://')) {
    return;
  }

  const injected = await ensureContentScriptInjected(tab.id);
  if (!injected) return;

  const [settings, lastSearch] = await Promise.all([
    getSettings(),
    getLastSearchText(),
  ]);

  let hostname = '';
  try {
    hostname = new URL(tab.url).hostname;
  } catch {
    hostname = '';
  }

  const sitePref = hostname ? settings.sitePreferences[hostname] : undefined;

  const stateResp = await chrome.tabs.sendMessage(tab.id, { type: 'GET_STATE' } as ContentMessage);
  const activeTableId = stateResp?.ok ? stateResp.data?.activeTableId ?? 'stcs-table-0' : 'stcs-table-0';

  const options: MatchSearchOptions = {
    queryText: lastSearch,
    tableId: activeTableId,
    matchMode: sitePref?.matchMode ?? settings.defaultMatchMode,
    caseSensitive: sitePref?.caseSensitive ?? settings.defaultCaseSensitive,
    columnIndex: sitePref?.columnIndex ?? 'all',
    selectionDelayMs: sitePref?.selectionDelayMs ?? settings.selectionDelayMs,
    highlightDurationMs: settings.highlightDurationMs,
  };

  await chrome.tabs.sendMessage(tab.id, {
    type: 'RUN_SELECTION',
    action,
    options,
  } as ContentMessage);
}

chrome.commands.onCommand.addListener((command) => {
  if (command === 'preview-matches') {
    runShortcutAction('preview').catch(() => {});
  } else if (command === 'select-matches') {
    runShortcutAction('selectMatching').catch(() => {});
  } else if (command === 'clear-selection') {
    runShortcutAction('clearExtensionSelection').catch(() => {});
  }
});

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type === 'ENSURE_CONTENT_SCRIPT' && typeof message.tabId === 'number') {
    ensureContentScriptInjected(message.tabId)
      .then((ok) => sendResponse({ ok }))
      .catch((err) => sendResponse({ ok: false, error: String(err) }));
    return true;
  }
  return false;
});
