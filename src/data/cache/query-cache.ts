type CacheEntry<T> = {
  value?: T;
  expiresAt: number;
  pending?: Promise<T>;
};

/** Small bounded in-memory cache with request de-duplication and prefix invalidation. */
export class QueryCache {
  private readonly entries = new Map<string, CacheEntry<unknown>>();

  constructor(private readonly maxEntries = 100) {}

  async getOrLoad<T>(key: string, loader: () => Promise<T>, ttlMs = 15_000): Promise<T> {
    const now = Date.now();
    const existing = this.entries.get(key) as CacheEntry<T> | undefined;
    if (existing?.value !== undefined && existing.expiresAt > now) return existing.value;
    if (existing?.pending) return existing.pending;

    const pending = loader().then((value) => {
      this.entries.set(key, { value, expiresAt: Date.now() + Math.max(0, ttlMs) });
      this.trim();
      return value;
    }).catch((error: unknown) => {
      this.entries.delete(key);
      throw error;
    });
    this.entries.set(key, { expiresAt: now + Math.max(0, ttlMs), pending });
    this.trim();
    return pending;
  }

  invalidate(keyOrPrefix: string): void {
    for (const key of this.entries.keys()) {
      if (key === keyOrPrefix || key.startsWith(keyOrPrefix)) this.entries.delete(key);
    }
  }

  clear(): void {
    this.entries.clear();
  }

  private trim(): void {
    while (this.entries.size > this.maxEntries) {
      const oldest = this.entries.keys().next().value as string | undefined;
      if (!oldest) return;
      this.entries.delete(oldest);
    }
  }
}

export const lmsQueryCache = new QueryCache();
