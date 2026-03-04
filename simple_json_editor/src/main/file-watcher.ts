import { watch as chokidarWatch, type FSWatcher as ChokidarFSWatcher } from 'chokidar';
import { TIMING } from './constants';

// ── Types ──

type FileChangeCallback = (filePath: string) => void;

interface WatchEntry {
  watcher: ChokidarFSWatcher;
  callback: FileChangeCallback;
  paused: boolean;
}

// ── FileWatcher Class ──

export class FileWatcher {
  private _watchers: Map<string, WatchEntry> = new Map();
  private _debounceTimers: Map<string, ReturnType<typeof setTimeout>> = new Map();

  // ── Watch a File ──

  watch(filePath: string, callback: FileChangeCallback): void {
    // Don't create duplicate watchers
    if (this._watchers.has(filePath)) return;

    const watcher = chokidarWatch(filePath, {
      persistent: true,
      ignoreInitial: true,
      awaitWriteFinish: {
        stabilityThreshold: 300,
        pollInterval: 100,
      },
    });

    const entry: WatchEntry = {
      watcher,
      callback,
      paused: false,
    };

    watcher.on('change', () => {
      if (entry.paused) return;
      this._debounce(filePath, () => callback(filePath), TIMING.FILE_WATCH_DEBOUNCE_MS);
    });

    watcher.on('error', (err: unknown) => {
      const message = err instanceof Error ? err.message : String(err);
      console.error('[file-watcher] Error watching', filePath, message);
    });

    this._watchers.set(filePath, entry);
  }

  // ── Unwatch a File ──

  unwatch(filePath: string): void {
    const entry = this._watchers.get(filePath);
    if (entry) {
      entry.watcher.close();
      this._watchers.delete(filePath);
    }

    // Clear any pending debounce timer
    const timer = this._debounceTimers.get(filePath);
    if (timer) {
      clearTimeout(timer);
      this._debounceTimers.delete(filePath);
    }
  }

  // ── Unwatch All Files ──

  unwatchAll(): void {
    for (const [filePath, entry] of this._watchers) {
      entry.watcher.close();
      const timer = this._debounceTimers.get(filePath);
      if (timer) clearTimeout(timer);
    }
    this._watchers.clear();
    this._debounceTimers.clear();
  }

  // ── Pause Watching (used before writing to avoid self-trigger) ──

  pauseWatch(filePath: string): void {
    const entry = this._watchers.get(filePath);
    if (entry) {
      entry.paused = true;
    }
  }

  // ── Resume Watching ──

  resumeWatch(filePath: string): void {
    const entry = this._watchers.get(filePath);
    if (entry) {
      entry.paused = false;
    }
  }

  // ── Cleanup ──

  destroy(): void {
    this.unwatchAll();
  }

  // ── Internal Debounce ──

  private _debounce(key: string, fn: () => void, delay: number): void {
    const existing = this._debounceTimers.get(key);
    if (existing) {
      clearTimeout(existing);
    }
    this._debounceTimers.set(
      key,
      setTimeout(() => {
        this._debounceTimers.delete(key);
        fn();
      }, delay),
    );
  }
}
