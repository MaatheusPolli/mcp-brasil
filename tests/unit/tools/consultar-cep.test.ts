import { describe, expect, it, vi } from 'vitest';
import { Cache } from '../../../src/infra/cache.js';
import { NotFoundError, ProviderError } from '../../../src/domain/errors.js';
import { createConsultarCepHandler } from '../../../src/tools/consultar-cep/handler.js';
import type { CepProvider, Endereco } from '../../../src/providers/types.js';

function makeProvider(impl: CepProvider['buscarCep']): CepProvider {
  return { nome: 'fake', buscarCep: impl };
}

describe('consultarCepHandler', () => {
  it('retorna o endereço formatado em caso de sucesso', async () => {
    const endereco: Endereco = {
      cep: '01310-100',
      logradouro: 'Av. Paulista',
      bairro: 'Bela Vista',
      cidade: 'São Paulo',
      uf: 'SP',
    };
    const buscarCep = vi.fn().mockResolvedValue(endereco);
    const handler = createConsultarCepHandler({
      cepProvider: makeProvider(buscarCep),
      cache: new Cache({ ttlMs: 1000 }),
    });

    const result = await handler({ cep: '01310-100' });

    expect(result.isError).toBeUndefined();
    expect(result.structuredContent).toEqual(endereco);
    expect(result.content[0]?.text).toContain('Av. Paulista');
  });

  it('usa o cache na segunda chamada com o mesmo CEP', async () => {
    const endereco: Endereco = {
      cep: '01310100',
      logradouro: 'Av. Paulista',
      bairro: 'Bela Vista',
      cidade: 'São Paulo',
      uf: 'SP',
    };
    const buscarCep = vi.fn().mockResolvedValue(endereco);
    const handler = createConsultarCepHandler({
      cepProvider: makeProvider(buscarCep),
      cache: new Cache({ ttlMs: 1000 }),
    });

    await handler({ cep: '01310-100' });
    await handler({ cep: '01310-100' });

    expect(buscarCep).toHaveBeenCalledTimes(1);
  });

  it('retorna erro amigável quando o CEP não é encontrado', async () => {
    const buscarCep = vi.fn().mockRejectedValue(new NotFoundError('CEP 00000-000 não encontrado'));
    const handler = createConsultarCepHandler({
      cepProvider: makeProvider(buscarCep),
      cache: new Cache({ ttlMs: 1000 }),
    });

    const result = await handler({ cep: '00000-000' });

    expect(result.isError).toBe(true);
    expect(result.content[0]?.text).toContain('não encontrado');
  });

  it('retorna erro amigável quando todos os providers falham', async () => {
    const buscarCep = vi.fn().mockRejectedValue(new ProviderError('falhou', 'fallback-cep'));
    const handler = createConsultarCepHandler({
      cepProvider: makeProvider(buscarCep),
      cache: new Cache({ ttlMs: 1000 }),
    });

    const result = await handler({ cep: '01310-100' });

    expect(result.isError).toBe(true);
    expect(result.content[0]?.text).toContain('Não foi possível consultar');
  });

  it('propaga erros inesperados', async () => {
    const buscarCep = vi.fn().mockRejectedValue(new Error('boom'));
    const handler = createConsultarCepHandler({
      cepProvider: makeProvider(buscarCep),
      cache: new Cache({ ttlMs: 1000 }),
    });

    await expect(handler({ cep: '01310-100' })).rejects.toThrow('boom');
  });
});
