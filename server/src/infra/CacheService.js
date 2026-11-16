/**
 * Small in-memory TTL cache (cache-aside pattern).
 * Concurrent misses for the same key share one in-flight load.
 */
export class CacheService {
  constructor({ ttlMs = 60_000, now = () => Date.now() } = {}) {
    this.ttlMs = ttlMs;
    this.now = now;
    this.store = new Map();
  }

  async getOrLoad(key, loader) {
    const hit = this.store.get(key);
    if (hit && hit.expiresAt > this.now()) return hit.value;

    const value = loader();
    this.store.set(key, { value, expiresAt: this.now() + this.ttlMs });
    try {
      return await value;
    } catch (err) {
      this.store.delete(key); // never cache failures
      throw err;
    }
  }

  invalidate(key) {
    this.store.delete(key);
  }
}
