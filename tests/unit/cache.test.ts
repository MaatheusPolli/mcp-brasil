import { describe, expect, it, vi } from 'vitest';
import { Cache } from '../../src/infra/cache.js';

describe('Cache', () => {
  it('retorna undefined para chave ausente', () => {
    const cache = new Cache<string, string>({ ttlMs: 1000 });
    expect(cache.get('x')).toBeUndefined();
  });

  it('armazena e recupera um valor', () => {
    const cache = new Cache<string, number>({ ttlMs: 1000 });
    cache.set('a', 1);
    expect(cache.get('a')).toBe(1);
    expect(cache.size).toBe(1);
  });

  it('expira o valor após o TTL', async () => {
    const cache = new Cache<string, number>({ ttlMs: 20 });
    cache.set('a', 1);
    await new Promise((resolve) => setTimeout(resolve, 40));
    expect(cache.get('a')).toBeUndefined();
  });

  it('getOrLoad usa o cache e não chama o loader de novo', async () => {
    const cache = new Cache<string, number>({ ttlMs: 1000 });
    const loader = vi.fn().mockResolvedValue(42);

    const first = await cache.getOrLoad('a', loader);
    const second = await cache.getOrLoad('a', loader);

    expect(first).toBe(42);
    expect(second).toBe(42);
    expect(loader).toHaveBeenCalledTimes(1);
  });

  it('clear remove todas as entradas', () => {
    const cache = new Cache<string, number>({ ttlMs: 1000 });
    cache.set('a', 1);
    cache.clear();
    expect(cache.get('a')).toBeUndefined();
    expect(cache.size).toBe(0);
  });

  it('deduplica chamadas concorrentes para a mesma chave (thundering herd)', async () => {
    const cache = new Cache<string, number>({ ttlMs: 1000 });
    let chamadasAoLoader = 0;
    const loader = vi.fn().mockImplementation(async () => {
      chamadasAoLoader += 1;
      await new Promise((resolve) => setTimeout(resolve, 10));
      return 42;
    });

    const [a, b, c] = await Promise.all([
      cache.getOrLoad('x', loader),
      cache.getOrLoad('x', loader),
      cache.getOrLoad('x', loader),
    ]);

    expect([a, b, c]).toEqual([42, 42, 42]);
    expect(chamadasAoLoader).toBe(1);
    expect(cache.get('x')).toBe(42);
  });

  it('permite nova tentativa após o loader falhar (não trava em erro)', async () => {
    const cache = new Cache<string, number>({ ttlMs: 1000 });
    const loader = vi
      .fn()
      .mockRejectedValueOnce(new Error('falha transitória'))
      .mockResolvedValueOnce(7);

    await expect(cache.getOrLoad('y', loader)).rejects.toThrow('falha transitória');
    await expect(cache.getOrLoad('y', loader)).resolves.toBe(7);
    expect(loader).toHaveBeenCalledTimes(2);
  });

  it('duas chamadas concorrentes que falham propagam o mesmo erro sem cachear', async () => {
    const cache = new Cache<string, number>({ ttlMs: 1000 });
    const loader = vi.fn().mockRejectedValue(new Error('boom'));

    const resultados = await Promise.allSettled([
      cache.getOrLoad('z', loader),
      cache.getOrLoad('z', loader),
    ]);

    expect(resultados[0]?.status).toBe('rejected');
    expect(resultados[1]?.status).toBe('rejected');
    expect(loader).toHaveBeenCalledTimes(1);
    expect(cache.get('z')).toBeUndefined();
  });
});
