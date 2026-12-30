import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { RATE_LIMIT_CAPACITY, fetchJson, rateLimiter } from '../../src/infra/http.js';
import { NotFoundError, ProviderError, RateLimitError } from '../../src/domain/errors.js';

const server = setupServer();

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
beforeEach(() => {
  rateLimiter.resetAll();
  // Congela só o relógio (os timers continuam reais): sem isso o bucket é
  // reabastecido enquanto o teste o esvazia numa máquina lenta.
  vi.useFakeTimers({ toFake: ['Date'] });
});
afterEach(() => {
  vi.useRealTimers();
  server.resetHandlers();
});
afterAll(() => server.close());

describe('fetchJson', () => {
  it('retorna o JSON quando a resposta é 2xx', async () => {
    server.use(http.get('https://example.test/ok', () => HttpResponse.json({ ok: true })));

    const data = await fetchJson<{ ok: boolean }>('https://example.test/ok', { provider: 'teste' });

    expect(data).toEqual({ ok: true });
  });

  it('lança NotFoundError sem tentar de novo quando a resposta é 404', async () => {
    let chamadas = 0;
    server.use(
      http.get('https://example.test/404', () => {
        chamadas += 1;
        return new HttpResponse(null, { status: 404 });
      }),
    );

    await expect(
      fetchJson('https://example.test/404', { provider: 'teste', retries: 2 }),
    ).rejects.toThrow(NotFoundError);
    expect(chamadas).toBe(1);
  });

  it('tenta novamente em erro 5xx e eventualmente lança ProviderError', async () => {
    let chamadas = 0;
    server.use(
      http.get('https://example.test/500', () => {
        chamadas += 1;
        return new HttpResponse(null, { status: 500 });
      }),
    );

    await expect(
      fetchJson('https://example.test/500', { provider: 'teste', retries: 2 }),
    ).rejects.toThrow(ProviderError);
    expect(chamadas).toBe(3);
  });

  it('recupera com sucesso após uma falha transitória', async () => {
    let chamadas = 0;
    server.use(
      http.get('https://example.test/flaky', () => {
        chamadas += 1;
        if (chamadas === 1) return new HttpResponse(null, { status: 500 });
        return HttpResponse.json({ recuperou: true });
      }),
    );

    const data = await fetchJson<{ recuperou: boolean }>('https://example.test/flaky', {
      provider: 'teste',
      retries: 2,
    });

    expect(data).toEqual({ recuperou: true });
    expect(chamadas).toBe(2);
  });

  it('bloqueia com RateLimitError após exceder a capacidade do bucket do provider', async () => {
    server.use(http.get('https://example.test/rate-limit', () => HttpResponse.json({ ok: true })));
    const provider = 'rate-limit-provider';

    // Consome toda a capacidade do bucket desse provider.
    for (let i = 0; i < RATE_LIMIT_CAPACITY; i++) {
      await fetchJson('https://example.test/rate-limit', { provider });
    }

    await expect(fetchJson('https://example.test/rate-limit', { provider })).rejects.toThrow(
      RateLimitError,
    );
  });

  it('não propaga o RateLimitError embrulhado em ProviderError', async () => {
    const provider = 'rate-limit-provider-2';
    server.use(
      http.get('https://example.test/rate-limit-2', () => HttpResponse.json({ ok: true })),
    );

    for (let i = 0; i < RATE_LIMIT_CAPACITY; i++) {
      await fetchJson('https://example.test/rate-limit-2', { provider });
    }

    try {
      await fetchJson('https://example.test/rate-limit-2', { provider });
      expect.unreachable('deveria ter lançado RateLimitError');
    } catch (error) {
      expect(error).toBeInstanceOf(RateLimitError);
      expect(error).not.toBeInstanceOf(ProviderError);
    }
  });

  it('mantém buckets independentes entre providers diferentes', async () => {
    server.use(
      http.get('https://example.test/rate-limit-3', () => HttpResponse.json({ ok: true })),
    );

    for (let i = 0; i < RATE_LIMIT_CAPACITY; i++) {
      await fetchJson('https://example.test/rate-limit-3', { provider: 'provider-a' });
    }

    // Um provider diferente tem seu próprio bucket, não é afetado pelo consumo acima.
    await expect(
      fetchJson('https://example.test/rate-limit-3', { provider: 'provider-b' }),
    ).resolves.toEqual({ ok: true });
  });
});
