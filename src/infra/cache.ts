import { LRUCache } from 'lru-cache';

export interface CacheOptions {
  ttlMs: number;
  max?: number;
}

// LRUCache exige K e V extends {} (qualquer valor não-nulo); é a própria
// assinatura da lib, não uma escolha nossa.
// eslint-disable-next-line @typescript-eslint/no-empty-object-type
export class Cache<K extends {}, V extends {}> {
  private readonly store: LRUCache<K, V>;
  // Deduplica chamadas concorrentes para a mesma chave ainda não cacheada,
  // para não disparar N requisições de rede idênticas em paralelo.
  private readonly pending = new Map<K, Promise<V>>();

  constructor(options: CacheOptions) {
    this.store = new LRUCache<K, V>({
      max: options.max ?? 500,
      ttl: options.ttlMs,
    });
  }

  get(key: K): V | undefined {
    return this.store.get(key);
  }

  set(key: K, value: V): void {
    this.store.set(key, value);
  }

  async getOrLoad(key: K, loader: () => Promise<V>): Promise<V> {
    const cached = this.get(key);
    if (cached !== undefined) return cached;

    const inFlight = this.pending.get(key);
    if (inFlight !== undefined) return inFlight;

    const promise = loader()
      .then((value) => {
        this.set(key, value);
        return value;
      })
      .finally(() => {
        this.pending.delete(key);
      });

    this.pending.set(key, promise);
    return promise;
  }

  get size(): number {
    return this.store.size;
  }

  clear(): void {
    this.store.clear();
  }
}
