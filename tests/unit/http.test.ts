import { afterEach, describe, expect, it, vi } from 'vitest';
import { fetchJson } from '../../src/infra/http.js';
import { ProviderError } from '../../src/domain/errors.js';

describe('fetchJson - timeout', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('traduz um abort de timeout em ProviderError com mensagem legível', async () => {
    const abortError = new DOMException('The operation was aborted', 'AbortError');
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(abortError));

    await expect(
      fetchJson('https://example.test/lento', { provider: 'teste', retries: 0 }),
    ).rejects.toThrow(ProviderError);
  });
});
