import { describe, expect, it, vi } from 'vitest';
import { RateLimiter } from '../../src/infra/rate-limit.js';

describe('RateLimiter', () => {
  it('permite consumo até a capacidade do bucket', () => {
    const limiter = new RateLimiter(3, 1);
    expect(limiter.tryConsume('viacep')).toBe(true);
    expect(limiter.tryConsume('viacep')).toBe(true);
    expect(limiter.tryConsume('viacep')).toBe(true);
  });

  it('bloqueia após esgotar os tokens', () => {
    const limiter = new RateLimiter(1, 1);
    expect(limiter.tryConsume('viacep')).toBe(true);
    expect(limiter.tryConsume('viacep')).toBe(false);
  });

  it('libera tokens novamente após o tempo de refill', async () => {
    vi.useFakeTimers();
    const limiter = new RateLimiter(1, 10);
    expect(limiter.tryConsume('viacep')).toBe(true);
    expect(limiter.tryConsume('viacep')).toBe(false);

    vi.advanceTimersByTime(200);

    expect(limiter.tryConsume('viacep')).toBe(true);
    vi.useRealTimers();
  });

  it('mantém buckets independentes por chave', () => {
    const limiter = new RateLimiter(1, 1);
    expect(limiter.tryConsume('viacep')).toBe(true);
    expect(limiter.tryConsume('brasilapi')).toBe(true);
    expect(limiter.tryConsume('viacep')).toBe(false);
  });

  it('resetAll devolve a capacidade total de todos os buckets', () => {
    const limiter = new RateLimiter(1, 1);
    expect(limiter.tryConsume('viacep')).toBe(true);
    expect(limiter.tryConsume('viacep')).toBe(false);

    limiter.resetAll();

    expect(limiter.tryConsume('viacep')).toBe(true);
  });
});
