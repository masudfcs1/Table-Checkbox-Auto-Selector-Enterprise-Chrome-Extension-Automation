export class TableMutationObserver {
  private observer: MutationObserver | null = null;
  private debounceTimer: number | null = null;
  private active = false;
  private lastMutationAt: number | null = null;
  private onChange: () => void;
  private debounceMs: number;

  constructor(onChange: () => void, debounceMs = 350) {
    this.onChange = onChange;
    this.debounceMs = debounceMs;
  }

  public isActive(): boolean {
    return this.active;
  }

  public getLastMutationAt(): number | null {
    return this.lastMutationAt;
  }

  public start(target: Node = document.body): void {
    if (this.active || !target) return;

    this.observer = new MutationObserver((mutations) => {
      const relevant = mutations.some((m) => {
        if (m.type !== 'childList') return false;
        // Ignore our own style tag or highlight class mutations
        for (const node of m.addedNodes) {
          if (node instanceof HTMLElement && node.id === 'stcs-highlight-styles') {
            return false;
          }
        }
        return m.addedNodes.length > 0 || m.removedNodes.length > 0;
      });

      if (!relevant) return;

      this.lastMutationAt = Date.now();
      if (this.debounceTimer !== null) {
        clearTimeout(this.debounceTimer);
      }
      this.debounceTimer = window.setTimeout(() => {
        this.debounceTimer = null;
        this.onChange();
      }, this.debounceMs);
    });

    this.observer.observe(target, {
      childList: true,
      subtree: true,
    });
    this.active = true;
  }

  public stop(): void {
    if (this.debounceTimer !== null) {
      clearTimeout(this.debounceTimer);
      this.debounceTimer = null;
    }
    this.observer?.disconnect();
    this.observer = null;
    this.active = false;
  }
}
