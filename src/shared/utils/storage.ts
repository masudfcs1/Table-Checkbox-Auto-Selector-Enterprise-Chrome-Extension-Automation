import type { ExtensionSettings, SavedSearchList, SitePreference } from '@shared/types';

export const DEFAULT_SETTINGS: ExtensionSettings = {
  defaultMatchMode: 'exact',
  defaultCaseSensitive: false,
  selectionDelayMs: 25,
  highlightDurationMs: 2500,
  rememberLastSearch: true,
  autoDetectTables: true,
  sitePreferences: {},
};

const STORAGE_KEYS = {
  SETTINGS: 'stcs_settings',
  LAST_SEARCH: 'stcs_last_search',
  SAVED_LISTS: 'stcs_saved_lists',
} as const;

function hasChromeStorage(): boolean {
  return typeof chrome !== 'undefined' && !!chrome.storage?.local;
}

export async function getSettings(): Promise<ExtensionSettings> {
  if (!hasChromeStorage()) return { ...DEFAULT_SETTINGS };
  const result = await chrome.storage.local.get(STORAGE_KEYS.SETTINGS);
  const stored = result[STORAGE_KEYS.SETTINGS] as Partial<ExtensionSettings> | undefined;
  return {
    ...DEFAULT_SETTINGS,
    ...stored,
    sitePreferences: {
      ...DEFAULT_SETTINGS.sitePreferences,
      ...(stored?.sitePreferences ?? {}),
    },
  };
}

export async function saveSettings(settings: ExtensionSettings): Promise<void> {
  if (!hasChromeStorage()) return;
  await chrome.storage.local.set({ [STORAGE_KEYS.SETTINGS]: settings });
}

export async function updateSitePreference(
  hostname: string,
  pref: Partial<SitePreference>
): Promise<ExtensionSettings> {
  const settings = await getSettings();
  const existing = settings.sitePreferences[hostname] ?? { hostname };
  const updated: ExtensionSettings = {
    ...settings,
    sitePreferences: {
      ...settings.sitePreferences,
      [hostname]: { ...existing, ...pref, hostname },
    },
  };
  await saveSettings(updated);
  return updated;
}

export async function getLastSearchText(): Promise<string> {
  if (!hasChromeStorage()) return '';
  const result = await chrome.storage.local.get(STORAGE_KEYS.LAST_SEARCH);
  return (result[STORAGE_KEYS.LAST_SEARCH] as string) ?? '';
}

export async function saveLastSearchText(text: string): Promise<void> {
  if (!hasChromeStorage()) return;
  await chrome.storage.local.set({ [STORAGE_KEYS.LAST_SEARCH]: text });
}

export async function getSavedSearchLists(): Promise<SavedSearchList[]> {
  if (!hasChromeStorage()) return [];
  const result = await chrome.storage.local.get(STORAGE_KEYS.SAVED_LISTS);
  return (result[STORAGE_KEYS.SAVED_LISTS] as SavedSearchList[]) ?? [];
}

export async function saveSearchList(
  name: string,
  itemsText: string
): Promise<SavedSearchList[]> {
  const lists = await getSavedSearchLists();
  const now = Date.now();
  const newList: SavedSearchList = {
    id: `list_${now}_${Math.random().toString(36).slice(2, 7)}`,
    name: name.trim(),
    itemsText,
    createdAt: now,
    updatedAt: now,
  };
  const updated = [newList, ...lists];
  if (hasChromeStorage()) {
    await chrome.storage.local.set({ [STORAGE_KEYS.SAVED_LISTS]: updated });
  }
  return updated;
}

export async function deleteSearchList(id: string): Promise<SavedSearchList[]> {
  const lists = await getSavedSearchLists();
  const updated = lists.filter((l) => l.id !== id);
  if (hasChromeStorage()) {
    await chrome.storage.local.set({ [STORAGE_KEYS.SAVED_LISTS]: updated });
  }
  return updated;
}
