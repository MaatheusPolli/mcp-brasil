import { describe, expect, it, vi } from 'vitest';
import { Cache } from '../../../src/infra/cache.js';
import { NotFoundError, ProviderError } from '../../../src/domain/errors.js';
import { createDddHandler } from '../../../src/tools/ddd/handler.js';
import type { DddInfo, DddProvider } from '../../../src/providers/types.js';

function makeProvider(impl: DddProvider['buscarDdd']): DddProvider {
  return { nome: 'fake', buscarDdd: impl };
}

const info: DddInfo = { estado: 'SP', cidades: ['São Paulo', 'Osasco'] };

describe('dddHandler', () => {
  it('retorna o estado e as cidades do DDD', async () => {
    const buscarDdd = vi.fn().mockResolvedValue(info);
    const handler = createDddHandler({
      dddProvider: makeProvider(buscarDdd),
      cache: new Cache({ ttlMs: 1000 }),
    });

    const result = await handler({ ddd: '11' });

    expect(result.isError).toBeUndefined();
    expect(result.structuredContent).toEqual({ ddd: '11', ...info });
    expect(result.content[0]?.text).toContain('SP');
  });

  it('retorna erro amigável para DDD inexistente', async () => {
    const buscarDdd = vi.fn().mockRejectedValue(new NotFoundError('não encontrado'));
    const handler = createDddHandler({
      dddProvider: makeProvider(buscarDdd),
      cache: new Cache({ ttlMs: 1000 }),
    });

    const result = await handler({ ddd: '00' });

    expect(result.isError).toBe(true);
  });

  it('retorna erro amigável em falha de provider', async () => {
    const buscarDdd = vi.fn().mockRejectedValue(new ProviderError('falhou', 'brasilapi'));
    const handler = createDddHandler({
      dddProvider: makeProvider(buscarDdd),
      cache: new Cache({ ttlMs: 1000 }),
    });

    const result = await handler({ ddd: '11' });

    expect(result.isError).toBe(true);
  });

  it('propaga erros inesperados', async () => {
    const buscarDdd = vi.fn().mockRejectedValue(new Error('boom'));
    const handler = createDddHandler({
      dddProvider: makeProvider(buscarDdd),
      cache: new Cache({ ttlMs: 1000 }),
    });

    await expect(handler({ ddd: '11' })).rejects.toThrow('boom');
  });
});
