import type {
  ContentMessage,
  ContentResponse,
  DetectedTableInfo,
  MatchedRowPreview,
  RuntimeTabState,
  SelectionSummary,
} from '@shared/types';
import { getSettings } from '@shared/utils/storage';
import { CheckboxManager } from './checkbox-manager';
import { TableMutationObserver } from './observer';
import { detectAllTables, type DetectedTableHandle } from './table-detector';

class ContentController {
  private tables: DetectedTableHandle[] = [];
  private activeTableId: string | null = null;
  private checkboxManager = new CheckboxManager();
  private lastSummary: SelectionSummary | null = null;
  private observer: TableMutationObserver;

  constructor() {
    this.observer = new TableMutationObserver(() => {
      this.refreshTables();
      try {
        chrome.runtime.sendMessage({
          type: 'TABLES_UPDATED',
          tables: this.tables.map((t) => t.info),
          lastMutationAt: this.observer.getLastMutationAt(),
        }).catch(() => {
          // Popup may be closed; ignore
        });
      } catch {
        // Ignore when extension context is invalidated
      }
    });

    this.init();
  }

  private async init(): Promise<void> {
    try {
      const settings = await getSettings();
      const hostname = window.location.hostname;
      const siteAuto = settings.sitePreferences[hostname]?.autoDetect;
      const shouldAutoDetect = siteAuto ?? settings.autoDetectTables;

      if (shouldAutoDetect) {
        this.refreshTables();
        this.observer.start(document.body);
      }
    } catch {
      this.refreshTables();
    }
  }

  public refreshTables(): DetectedTableInfo[] {
    this.tables = detectAllTables(document);
    if (
      this.activeTableId &&
      !this.tables.some((t) => t.info.id === this.activeTableId)
    ) {
      this.activeTableId = this.tables[0]?.info.id ?? null;
    } else if (!this.activeTableId && this.tables.length > 0) {
      this.activeTableId = this.tables[0].info.id;
    }
    return this.tables.map((t) => t.info);
  }

  public getState(): RuntimeTabState {
    if (this.tables.length === 0) {
      this.refreshTables();
    }
    return {
      url: window.location.href,
      hostname: window.location.hostname,
      tables: this.tables.map((t) => t.info),
      activeTableId: this.activeTableId,
      extensionSelectedCount: this.checkboxManager.getExtensionSelectedCount(),
      lastSummary: this.lastSummary,
      observerActive: this.observer.isActive(),
      lastMutationAt: this.observer.getLastMutationAt(),
    };
  }

  public async handleMessage(
    message: ContentMessage
  ): Promise<ContentResponse<unknown>> {
    try {
      switch (message.type) {
        case 'PING':
          return { ok: true, data: { alive: true } };

        case 'DETECT_TABLES': {
          const detected = this.refreshTables();
          return { ok: true, data: detected };
        }

        case 'GET_STATE':
          return { ok: true, data: this.getState() };

        case 'HIGHLIGHT_TABLE': {
          const table = this.tables.find((t) => t.info.id === message.tableId);
          if (!table) {
            return { ok: false, error: 'Selected table was not found on the page.' };
          }
          this.activeTableId = table.info.id;
          this.checkboxManager.highlightTable(table);
          return { ok: true, data: true };
        }

        case 'STOP_SELECTION': {
          this.checkboxManager.stopSelection();
          return { ok: true, data: true };
        }

        case 'SET_OBSERVER': {
          if (message.enabled) {
            this.observer.start(document.body);
          } else {
            this.observer.stop();
          }
          return { ok: true, data: { observerActive: this.observer.isActive() } };
        }

        case 'RUN_SELECTION': {
          // Always re-scan tables before running to catch pagination/dynamic rows
          this.refreshTables();
          const targetTable =
            this.tables.find((t) => t.info.id === message.options.tableId) ??
            this.tables[0];

          if (!targetTable) {
            return {
              ok: false,
              error: 'No tables detected on this page. Try scrolling or reloading.',
            };
          }

          this.activeTableId = targetTable.info.id;
          const result: {
            summary: SelectionSummary;
            previews: MatchedRowPreview[];
          } = await this.checkboxManager.executeAction(
            targetTable,
            message.action,
            message.options,
            (processed, total) => {
              try {
                chrome.runtime.sendMessage({
                  type: 'SELECTION_PROGRESS',
                  progress: { processed, total, running: true },
                }).catch(() => {});
              } catch {
                // Ignore
              }
            }
          );

          this.lastSummary = result.summary;
          return { ok: true, data: result };
        }

        default:
          return { ok: false, error: 'Unsupported message type.' };
      }
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'Unknown content script error',
      };
    }
  }
}

// Guard against duplicate injection when injected programmatically via chrome.scripting
const GLOBAL_KEY = '__stcsContentControllerLoaded';
if (!(window as unknown as Record<string, unknown>)[GLOBAL_KEY]) {
  (window as unknown as Record<string, unknown>)[GLOBAL_KEY] = true;
  const controller = new ContentController();

  chrome.runtime.onMessage.addListener(
    (
      message: ContentMessage,
      _sender: chrome.runtime.MessageSender,
      sendResponse: (response: ContentResponse<unknown>) => void
    ) => {
      controller.handleMessage(message).then(sendResponse);
      return true; // keep channel open for async response
    }
  );
}
