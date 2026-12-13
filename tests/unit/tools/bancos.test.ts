import { describe, expect, it, vi } from 'vitest';
import { Cache } from '../../../src/infra/cache.js';
import { NotFoundError, ProviderError } from '../../../src/domain/errors.js';
import {
  createConsultarBancoHandler,
  createListarBancosHandler,
} from '../../../src/tools/bancos/handler.js';
import type { Banco, BancoProvider } from '../../../src/providers/types.js';

function makeProvider(overrides: Partial<BancoProvider> = {}): BancoProvider {
  return {
    nome: 'fake',
    listarBancos: vi.fn().mockResolvedValue([]),
    buscarBanco: vi.fn().mockRejectedValue(new Error('não implementado')),
    ...overrides,
  };
}

const itau: Banco = { codigo: '341', nome: 'Itaú Unibanco', ispb: '60701190' };

describe('listarBancosHandler', () => {
  it('retorna a lista de bancos', async () => {
    const listarBancos = vi.fn().mockResolvedValue([itau]);
    const bancoProvider = makeProvider({ listarBancos });
    const handler = createListarBancosHandler({
      bancoProvider,
      listaCache: new Cache({ ttlMs: 1000, max: 1 }),
      bancoCache: new Cache({ ttlMs: 1000 }),
    });

    const result = await handler();

    expect(result.isError).toBeUndefined();
    expect(result.structuredContent).toEqual({ bancos: [itau] });
    expect(result.content[0]?.text).toContain('Itaú Unibanco');
  });

  it('usa cache na segunda chamada', async () => {
    const listarBancos = vi.fn().mockResolvedValue([itau]);
    const bancoProvider = makeProvider({ listarBancos });
    const handler = createListarBancosHandler({
      bancoProvider,
      listaCache: new Cache({ ttlMs: 1000, max: 1 }),
      bancoCache: new Cache({ ttlMs: 1000 }),
    });

    await handler();
    await handler();

    expect(listarBancos).toHaveBeenCalledTimes(1);
  });

  it('retorna erro amigável em falha de provider', async () => {
    const listarBancos = vi.fn().mockRejectedValue(new ProviderError('falhou', 'brasilapi'));
    const bancoProvider = makeProvider({ listarBancos });
    const handler = createListarBancosHandler({
      bancoProvider,
      listaCache: new Cache({ ttlMs: 1000, max: 1 }),
      bancoCache: new Cache({ ttlMs: 1000 }),
    });

    const result = await handler();

    expect(result.isError).toBe(true);
  });

  it('propaga erros inesperados', async () => {
    const listarBancos = vi.fn().mockRejectedValue(new Error('boom'));
    const bancoProvider = makeProvider({ listarBancos });
    const handler = createListarBancosHandler({
      bancoProvider,
      listaCache: new Cache({ ttlMs: 1000, max: 1 }),
      bancoCache: new Cache({ ttlMs: 1000 }),
    });

    await expect(handler()).rejects.toThrow('boom');
  });
});

describe('consultarBancoHandler', () => {
  it('retorna o banco formatado', async () => {
    const buscarBanco = vi.fn().mockResolvedValue(itau);
    const bancoProvider = makeProvider({ buscarBanco });
    const handler = createConsultarBancoHandler({
      bancoProvider,
      listaCache: new Cache({ ttlMs: 1000, max: 1 }),
      bancoCache: new Cache({ ttlMs: 1000 }),
    });

    const result = await handler({ codigo: '341' });

    expect(result.structuredContent).toEqual(itau);
    expect(buscarBanco).toHaveBeenCalledWith('341');
  });

  it('normaliza o código com zero à esquerda', async () => {
    const buscarBanco = vi
      .fn()
      .mockResolvedValue({ codigo: '001', nome: 'Banco do Brasil', ispb: '00000000' });
    const bancoProvider = makeProvider({ buscarBanco });
    const handler = createConsultarBancoHandler({
      bancoProvider,
      listaCache: new Cache({ ttlMs: 1000, max: 1 }),
      bancoCache: new Cache({ ttlMs: 1000 }),
    });

    await handler({ codigo: '1' });

    expect(buscarBanco).toHaveBeenCalledWith('001');
  });

  it('retorna erro amigável quando o banco não é encontrado', async () => {
    const buscarBanco = vi.fn().mockRejectedValue(new NotFoundError('não encontrado'));
    const bancoProvider = makeProvider({ buscarBanco });
    const handler = createConsultarBancoHandler({
      bancoProvider,
      listaCache: new Cache({ ttlMs: 1000, max: 1 }),
      bancoCache: new Cache({ ttlMs: 1000 }),
    });

    const result = await handler({ codigo: '999' });

    expect(result.isError).toBe(true);
    expect(result.content[0]?.text).toContain('Nenhum banco encontrado');
  });

  it('retorna erro amigável em falha de provider', async () => {
    const buscarBanco = vi.fn().mockRejectedValue(new ProviderError('falhou', 'brasilapi'));
    const bancoProvider = makeProvider({ buscarBanco });
    const handler = createConsultarBancoHandler({
      bancoProvider,
      listaCache: new Cache({ ttlMs: 1000, max: 1 }),
      bancoCache: new Cache({ ttlMs: 1000 }),
    });

    const result = await handler({ codigo: '341' });

    expect(result.isError).toBe(true);
    expect(result.content[0]?.text).toContain('Não foi possível consultar');
  });

  it('propaga erros inesperados', async () => {
    const buscarBanco = vi.fn().mockRejectedValue(new Error('boom'));
    const bancoProvider = makeProvider({ buscarBanco });
    const handler = createConsultarBancoHandler({
      bancoProvider,
      listaCache: new Cache({ ttlMs: 1000, max: 1 }),
      bancoCache: new Cache({ ttlMs: 1000 }),
    });

    await expect(handler({ codigo: '341' })).rejects.toThrow('boom');
  });
});
