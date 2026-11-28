import type { IKeyValueCache } from '../../domain/ports/cachePort';

interface StoredEntry<T> {
  readonly value: T;
  readonly storedAt: number;
}

export interface BoundedCacheOptions {
  readonly storageKey: string;
  readonly maxEntries: number;
  readonly ttlMs?: number;
}

/**
 * Bounded LRU in-memory + localStorage cache adapter.
 * Hydrates lazily once from localStorage (avoiding JSON.parse on every lookup),
 * evicts least-recently-used keys past `maxEntries`, and respects optional TTL.
 */
export class BoundedStorageCache<T> implements IKeyValueCache<T> {
  private readonly storageKey: string;
  private readonly maxEntries: number;
  private readonly ttlMs?: number;
  private memory: Map<string, StoredEntry<T>> | null = null;

  constructor(options: BoundedCacheOptions) {
    this.storageKey = options.storageKey;
    this.maxEntries = Math.max(1, options.maxEntries);
    this.ttlMs = options.ttlMs;
  }

  private ensureHydrated(): Map<string, StoredEntry<T>> {
    if (this.memory !== null) {
      return this.memory;
    }

    const map = new Map<string, StoredEntry<T>>();
    try {
      if (typeof localStorage !== 'undefined') {
        const raw = localStorage.getItem(this.storageKey);
        if (raw) {
          const parsed: unknown = JSON.parse(raw);
          if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
            const now = Date.now();
            const entries = Object.entries(
              parsed as Record<string, StoredEntry<T>>,
            ).filter(([, entry]) => {
              if (!entry || typeof entry !== 'object' || !('value' in entry)) {
                return false;
              }
              if (
                this.ttlMs !== undefined &&
                typeof entry.storedAt === 'number' &&
                now - entry.storedAt >= this.ttlMs
              ) {
                return false;
              }
              return true;
            });

            entries
              .sort((a, b) => (a[1].storedAt ?? 0) - (b[1].storedAt ?? 0))
              .slice(-this.maxEntries)
              .forEach(([k, entry]) => {
                map.set(k, entry);
              });
          }
        }
      }
    } catch {
      // Ignore malformed storage entries
    }

    this.memory = map;
    return map;
  }

  private persist(): void {
    if (!this.memory || typeof localStorage === 'undefined') return;
    try {
      const serialized = Object.fromEntries(this.memory.entries());
      localStorage.setItem(this.storageKey, JSON.stringify(serialized));
    } catch {
      // Ignore storage quota errors gracefully
    }
  }

  public get(key: string): T | undefined {
    const map = this.ensureHydrated();
    const entry = map.get(key);
    if (!entry) return undefined;

    if (this.ttlMs !== undefined && Date.now() - entry.storedAt >= this.ttlMs) {
      map.delete(key);
      this.persist();
      return undefined;
    }

    // Refresh LRU recency
    map.delete(key);
    map.set(key, entry);
    return entry.value;
  }

  public set(key: string, value: T): void {
    const map = this.ensureHydrated();
    if (map.has(key)) {
      map.delete(key);
    }
    map.set(key, { value, storedAt: Date.now() });

    while (map.size > this.maxEntries) {
      const oldestKey = map.keys().next().value;
      if (oldestKey === undefined) break;
      map.delete(oldestKey);
    }

    this.persist();
  }

  public delete(key: string): void {
    const map = this.ensureHydrated();
    if (map.delete(key)) {
      this.persist();
    }
  }

  public clear(): void {
    this.memory = new Map();
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.removeItem(this.storageKey);
      }
    } catch {
      // Ignore
    }
  }
}
