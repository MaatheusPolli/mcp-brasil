import { describe, expect, it, vi } from 'vitest';
import { Cache } from '../../../src/infra/cache.js';
import { NotFoundError, ProviderError } from '../../../src/domain/errors.js';
import { createConsultarCnpjHandler } from '../../../src/tools/consultar-cnpj/handler.js';
import type { CnpjProvider, DadosCnpj } from '../../../src/providers/types.js';

function makeProvider(impl: CnpjProvider['buscarCnpj']): CnpjProvider {
  return { nome: 'fake', buscarCnpj: impl };
}

const dadosValidos: DadosCnpj = {
  cnpj: '11.222.333/0001-81',
  razaoSocial: 'Empresa Exemplo LTDA',
  nomeFantasia: 'Exemplo',
  situacao: 'ATIVA',
  cnae: 'Comércio varejista',
  porte: 'DEMAIS',
  endereco: {
    cep: '01310-100',
    logradouro: 'Av. Paulista',
    bairro: 'Bela Vista',
    cidade: 'São Paulo',
    uf: 'SP',
  },
  socios: [{ nome: 'Fulano de Tal', qualificacao: 'Sócio-Administrador' }],
};

describe('consultarCnpjHandler', () => {
  it('rejeita documento com dígito verificador inválido antes de consultar', async () => {
    const buscarCnpj = vi.fn();
    const handler = createConsultarCnpjHandler({
      cnpjProvider: makeProvider(buscarCnpj),
      cache: new Cache({ ttlMs: 1000 }),
    });

    const result = await handler({ cnpj: '11.222.333/0001-82' });

    expect(result.isError).toBe(true);
    expect(result.content[0]?.text).toContain('dígito verificador inválido');
    expect(buscarCnpj).not.toHaveBeenCalled();
  });

  it('rejeita documento com tamanho incorreto sem consultar o provider', async () => {
    const buscarCnpj = vi.fn();
    const handler = createConsultarCnpjHandler({
      cnpjProvider: makeProvider(buscarCnpj),
      cache: new Cache({ ttlMs: 1000 }),
    });

    const result = await handler({ cnpj: '123' });

    expect(result.isError).toBe(true);
    expect(buscarCnpj).not.toHaveBeenCalled();
  });

  it('retorna os dados formatados para um CNPJ válido', async () => {
    const buscarCnpj = vi.fn().mockResolvedValue(dadosValidos);
    const handler = createConsultarCnpjHandler({
      cnpjProvider: makeProvider(buscarCnpj),
      cache: new Cache({ ttlMs: 1000 }),
    });

    const result = await handler({ cnpj: '11.222.333/0001-81' });

    expect(result.isError).toBeUndefined();
    expect(result.structuredContent).toEqual(dadosValidos);
    expect(result.content[0]?.text).toContain('Empresa Exemplo LTDA');
  });

  it('retorna erro amigável quando o CNPJ não é encontrado', async () => {
    const buscarCnpj = vi.fn().mockRejectedValue(new NotFoundError('CNPJ não encontrado'));
    const handler = createConsultarCnpjHandler({
      cnpjProvider: makeProvider(buscarCnpj),
      cache: new Cache({ ttlMs: 1000 }),
    });

    const result = await handler({ cnpj: '11.222.333/0001-81' });

    expect(result.isError).toBe(true);
    expect(result.content[0]?.text).toContain('não encontrado');
  });

  it('retorna erro amigável em falha de provider', async () => {
    const buscarCnpj = vi.fn().mockRejectedValue(new ProviderError('falhou', 'brasilapi'));
    const handler = createConsultarCnpjHandler({
      cnpjProvider: makeProvider(buscarCnpj),
      cache: new Cache({ ttlMs: 1000 }),
    });

    const result = await handler({ cnpj: '11.222.333/0001-81' });

    expect(result.isError).toBe(true);
    expect(result.content[0]?.text).toContain('Não foi possível consultar');
  });

  it('propaga erros inesperados', async () => {
    const buscarCnpj = vi.fn().mockRejectedValue(new Error('boom'));
    const handler = createConsultarCnpjHandler({
      cnpjProvider: makeProvider(buscarCnpj),
      cache: new Cache({ ttlMs: 1000 }),
    });

    await expect(handler({ cnpj: '11.222.333/0001-81' })).rejects.toThrow('boom');
  });

  it('formata a mensagem sem sócios e sem nome fantasia', async () => {
    const dadosSemExtras = {
      ...dadosValidos,
      nomeFantasia: '',
      socios: [],
    };
    const buscarCnpj = vi.fn().mockResolvedValue(dadosSemExtras);
    const handler = createConsultarCnpjHandler({
      cnpjProvider: makeProvider(buscarCnpj),
      cache: new Cache({ ttlMs: 1000 }),
    });

    const result = await handler({ cnpj: '11.222.333/0001-81' });

    expect(result.content[0]?.text).toContain('nenhum sócio informado');
    expect(result.content[0]?.text).not.toContain('()');
  });
});
