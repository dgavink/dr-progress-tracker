import { Redis } from '@upstash/redis';
import fs from 'node:fs';

export interface Store {
  get<T>(key: string): Promise<T | null>;
  set(key: string, value: unknown): Promise<void>;
  /** Increase a counter and make it expire after ttlSeconds (set on first increment). */
  incr(key: string, ttlSeconds: number): Promise<number>;
}

class MemoryStore implements Store {
  private data = new Map<string, unknown>();
  private counters = new Map<string, { n: number; exp: number }>();
  constructor(private file?: string) {
    if (file && fs.existsSync(file)) {
      try {
        this.data = new Map(Object.entries(JSON.parse(fs.readFileSync(file, 'utf8'))));
      } catch {
        /* start empty */
      }
    }
  }
  private persist() {
    if (!this.file) return;
    fs.mkdirSync(this.file.replace(/[\\/][^\\/]+$/, ''), { recursive: true });
    fs.writeFileSync(this.file, JSON.stringify(Object.fromEntries(this.data)));
  }
  async get<T>(key: string) {
    return (this.data.get(key) as T | undefined) ?? null;
  }
  async set(key: string, value: unknown) {
    this.data.set(key, JSON.parse(JSON.stringify(value)));
    this.persist();
  }
  async incr(key: string, ttlSeconds: number) {
    const now = Date.now();
    const c = this.counters.get(key);
    if (!c || c.exp < now) {
      this.counters.set(key, { n: 1, exp: now + ttlSeconds * 1000 });
      return 1;
    }
    c.n += 1;
    return c.n;
  }
}

class RedisStore implements Store {
  constructor(private redis: Redis) {}
  async get<T>(key: string) {
    return (await this.redis.get<T>(key)) ?? null;
  }
  async set(key: string, value: unknown) {
    await this.redis.set(key, value);
  }
  async incr(key: string, ttlSeconds: number) {
    const n = await this.redis.incr(key);
    if (n === 1) await this.redis.expire(key, ttlSeconds);
    return n;
  }
}

let store: Store | undefined;

/** Redis in production (Upstash via Vercel Marketplace); in-memory store for local dev and tests. */
export function getStore(): Store {
  if (store) return store;
  const url = process.env.UPSTASH_REDIS_REST_URL ?? process.env.KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN ?? process.env.KV_REST_API_TOKEN;
  if (url && token) {
    store = new RedisStore(new Redis({ url, token }));
  } else if (process.env.VERCEL) {
    throw new Error('Redis is not configured: add the Upstash Redis integration in Vercel.');
  } else {
    store = new MemoryStore(process.env.DEV_STORE_FILE);
  }
  return store;
}

export function resetStoreForTests() {
  store = undefined;
}
