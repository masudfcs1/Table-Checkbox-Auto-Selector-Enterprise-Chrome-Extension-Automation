import React, { useEffect, useState } from 'react';
import {
  CheckSquare,
  Save,
  RotateCcw,
  Keyboard,
  Globe,
  Trash2,
  Plus,
  CheckCircle2,
  ShieldCheck,
} from 'lucide-react';
import type { ExtensionSettings, MatchMode } from '@shared/types';
import {
  DEFAULT_SETTINGS,
  getSettings,
  saveSettings,
} from '@shared/utils/storage';

export const OptionsApp: React.FC = () => {
  const [settings, setSettings] = useState<ExtensionSettings>(DEFAULT_SETTINGS);
  const [savedNotice, setSavedNotice] = useState(false);
  const [newHost, setNewHost] = useState('');
  const [commands, setCommands] = useState<chrome.commands.Command[]>([]);

  useEffect(() => {
    getSettings().then(setSettings);
    if (typeof chrome !== 'undefined' && chrome.commands?.getAll) {
      chrome.commands.getAll().then(setCommands).catch(() => {});
    }
  }, []);

  const handleSave = async () => {
    await saveSettings(settings);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2500);
  };

  const handleReset = async () => {
    setSettings({ ...DEFAULT_SETTINGS });
    await saveSettings({ ...DEFAULT_SETTINGS });
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2500);
  };

  const handleAddSite = () => {
    const host = newHost.trim().toLowerCase();
    if (!host) return;
    setSettings((prev) => ({
      ...prev,
      sitePreferences: {
        ...prev.sitePreferences,
        [host]: {
          hostname: host,
          matchMode: prev.defaultMatchMode,
          caseSensitive: prev.defaultCaseSensitive,
          selectionDelayMs: prev.selectionDelayMs,
          autoDetect: true,
        },
      },
    }));
    setNewHost('');
  };

  const handleDeleteSite = (hostname: string) => {
    setSettings((prev) => {
      const next = { ...prev.sitePreferences };
      delete next[hostname];
      return { ...prev, sitePreferences: next };
    });
  };

  const openChromeShortcuts = () => {
    if (typeof chrome !== 'undefined' && chrome.tabs?.create) {
      chrome.tabs.create({ url: 'chrome://extensions/shortcuts' });
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 py-8 px-4">
      <div className="max-w-3xl mx-auto space-y-6">
        {/* Header */}
        <header className="bg-gradient-to-r from-indigo-600 to-blue-600 rounded-2xl p-6 text-white shadow-md flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-white/15 p-2.5 rounded-xl border border-white/20">
              <CheckSquare className="w-7 h-7 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold">
                Smart Table Checkbox Auto Selector
              </h1>
              <p className="text-sm text-indigo-100">
                Enterprise Configuration & Site Preferences
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {savedNotice && (
              <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-500/20 border border-emerald-300/30 text-xs font-medium">
                <CheckCircle2 className="w-4 h-4" />
                Saved
              </span>
            )}
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white/15 hover:bg-white/25 text-xs font-semibold transition"
            >
              <RotateCcw className="w-4 h-4" />
              Reset Defaults
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-white text-indigo-700 hover:bg-indigo-50 text-xs font-bold shadow-sm transition"
            >
              <Save className="w-4 h-4" />
              Save Settings
            </button>
          </div>
        </header>

        {/* General & Matching Defaults */}
        <section className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5">
          <h2 className="text-base font-bold text-slate-800">
            Matching & Timing Defaults
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Default Matching Mode
              </label>
              <select
                value={settings.defaultMatchMode}
                onChange={(e) =>
                  setSettings((prev) => ({
                    ...prev,
                    defaultMatchMode: e.target.value as MatchMode,
                  }))
                }
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              >
                <option value="exact">Exact Match</option>
                <option value="contains">Contains</option>
                <option value="startsWith">Starts With</option>
                <option value="endsWith">Ends With</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Selection Delay Between Checkboxes (ms)
              </label>
              <input
                type="number"
                min={0}
                max={2000}
                step={5}
                value={settings.selectionDelayMs}
                onChange={(e) =>
                  setSettings((prev) => ({
                    ...prev,
                    selectionDelayMs: Math.max(0, Number(e.target.value) || 0),
                  }))
                }
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
              <p className="text-[11px] text-slate-500 mt-1">
                Use 0 ms for instant selection, or 25–100 ms for UI frameworks that debounce row events.
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Row Highlight Duration (ms)
              </label>
              <input
                type="number"
                min={0}
                max={15000}
                step={250}
                value={settings.highlightDurationMs}
                onChange={(e) =>
                  setSettings((prev) => ({
                    ...prev,
                    highlightDurationMs: Math.max(0, Number(e.target.value) || 0),
                  }))
                }
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <div className="flex flex-col justify-center space-y-3 pt-2">
              <label className="flex items-center gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.defaultCaseSensitive}
                  onChange={(e) =>
                    setSettings((prev) => ({
                      ...prev,
                      defaultCaseSensitive: e.target.checked,
                    }))
                  }
                  className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 w-4 h-4"
                />
                <span className="text-sm text-slate-700 font-medium">
                  Default to Case-Sensitive Matching
                </span>
              </label>

              <label className="flex items-center gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.rememberLastSearch}
                  onChange={(e) =>
                    setSettings((prev) => ({
                      ...prev,
                      rememberLastSearch: e.target.checked,
                    }))
                  }
                  className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 w-4 h-4"
                />
                <span className="text-sm text-slate-700 font-medium">
                  Remember Last Search List Locally
                </span>
              </label>

              <label className="flex items-center gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.autoDetectTables}
                  onChange={(e) =>
                    setSettings((prev) => ({
                      ...prev,
                      autoDetectTables: e.target.checked,
                    }))
                  }
                  className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 w-4 h-4"
                />
                <span className="text-sm text-slate-700 font-medium">
                  Enable Automatic Table Detection & MutationObserver
                </span>
              </label>
            </div>
          </div>
        </section>

        {/* Keyboard Shortcuts */}
        <section className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Keyboard className="w-5 h-5 text-indigo-600" />
              <h2 className="text-base font-bold text-slate-800">
                Keyboard Shortcuts
              </h2>
            </div>
            <button
              type="button"
              onClick={openChromeShortcuts}
              className="px-3 py-1.5 rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-100 text-xs font-semibold transition"
            >
              Configure in Chrome
            </button>
          </div>

          <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
            {(commands.length > 0
              ? commands
              : [
                  { name: 'preview-matches', description: 'Preview matching table rows', shortcut: 'Alt+Shift+P' },
                  { name: 'select-matches', description: 'Select matching table row checkboxes', shortcut: 'Alt+Shift+S' },
                  { name: 'clear-selection', description: 'Clear extension-applied selections', shortcut: 'Alt+Shift+C' },
                ]
            ).map((cmd) => (
              <div
                key={cmd.name}
                className="flex items-center justify-between px-4 py-2.5 bg-white text-sm"
              >
                <span className="text-slate-700 font-medium">
                  {cmd.description || cmd.name}
                </span>
                <kbd className="px-2.5 py-1 rounded bg-slate-100 border border-slate-200 font-mono text-xs text-slate-700">
                  {cmd.shortcut || 'Not assigned'}
                </kbd>
              </div>
            ))}
          </div>
        </section>

        {/* Website-Specific Preferences */}
        <section className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
          <div className="flex items-center gap-2">
            <Globe className="w-5 h-5 text-indigo-600" />
            <h2 className="text-base font-bold text-slate-800">
              Website-Specific Preferences
            </h2>
          </div>

          <div className="flex gap-2">
            <input
              type="text"
              value={newHost}
              onChange={(e) => setNewHost(e.target.value)}
              placeholder="Add hostname (e.g. admin.company.com)"
              className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              onKeyDown={(e) => e.key === 'Enter' && handleAddSite()}
            />
            <button
              type="button"
              onClick={handleAddSite}
              className="inline-flex items-center gap-1 px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 transition"
            >
              <Plus className="w-4 h-4" />
              Add Site
            </button>
          </div>

          {Object.keys(settings.sitePreferences).length === 0 ? (
            <p className="text-sm text-slate-500 py-2">
              No website-specific overrides configured yet. You can also save them directly from the extension popup.
            </p>
          ) : (
            <div className="space-y-2">
              {Object.values(settings.sitePreferences).map((pref) => (
                <div
                  key={pref.hostname}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-3 bg-slate-50/50"
                >
                  <span className="font-mono text-sm font-semibold text-slate-800">
                    {pref.hostname}
                  </span>

                  <div className="flex items-center gap-2">
                    <select
                      value={pref.matchMode ?? settings.defaultMatchMode}
                      onChange={(e) =>
                        setSettings((prev) => ({
                          ...prev,
                          sitePreferences: {
                            ...prev.sitePreferences,
                            [pref.hostname]: {
                              ...pref,
                              matchMode: e.target.value as MatchMode,
                            },
                          },
                        }))
                      }
                      className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs"
                    >
                      <option value="exact">Exact</option>
                      <option value="contains">Contains</option>
                      <option value="startsWith">Starts With</option>
                      <option value="endsWith">Ends With</option>
                    </select>

                    <input
                      type="number"
                      min={0}
                      max={2000}
                      value={pref.selectionDelayMs ?? settings.selectionDelayMs}
                      onChange={(e) =>
                        setSettings((prev) => ({
                          ...prev,
                          sitePreferences: {
                            ...prev.sitePreferences,
                            [pref.hostname]: {
                              ...pref,
                              selectionDelayMs: Math.max(0, Number(e.target.value) || 0),
                            },
                          },
                        }))
                      }
                      className="w-20 rounded-md border border-slate-300 bg-white px-2 py-1 text-xs"
                      title="Delay (ms)"
                    />

                    <button
                      type="button"
                      onClick={() => handleDeleteSite(pref.hostname)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 transition"
                      title="Remove site preference"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Privacy Notice */}
        <footer className="flex items-center justify-center gap-2 text-xs text-slate-500 py-2">
          <ShieldCheck className="w-4 h-4 text-emerald-600" />
          <span>
            100% Local Processing — No external API calls, no analytics, no browsing history collection.
          </span>
        </footer>
      </div>
    </div>
  );
};
