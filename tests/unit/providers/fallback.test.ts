import { describe, expect, it, vi } from 'vitest';
import { NotFoundError, ProviderError } from '../../../src/domain/errors.js';
import { FallbackCepProvider } from '../../../src/providers/fallback.js';
import type { CepProvider, Endereco } from '../../../src/providers/types.js';

function makeProvider(nome: string, impl: CepProvider['buscarCep']): CepProvider {
  return { nome, buscarCep: impl };
}

const endereco: Endereco = {
  cep: '01310-100',
  logradouro: 'Av. Paulista',
  bairro: 'Bela Vista',
  cidade: 'São Paulo',
  uf: 'SP',
};

describe('FallbackCepProvider', () => {
  it('lança erro na construção se a lista de providers estiver vazia', () => {
    expect(() => new FallbackCepProvider([])).toThrow('precisa de ao menos um provider');
  });

  it('usa o primeiro provider quando ele funciona', async () => {
    const primeiro = makeProvider('a', vi.fn().mockResolvedValue(endereco));
    const segundo = makeProvider('b', vi.fn());
    const provider = new FallbackCepProvider([primeiro, segundo]);

    const resultado = await provider.buscarCep('01310-100');

    expect(resultado).toEqual(endereco);
    expect(segundo.buscarCep).not.toHaveBeenCalled();
  });

  it('cai para o próximo provider em falha de infraestrutura', async () => {
    const primeiro = makeProvider('a', vi.fn().mockRejectedValue(new Error('timeout')));
    const segundo = makeProvider('b', vi.fn().mockResolvedValue(endereco));
    const provider = new FallbackCepProvider([primeiro, segundo]);

    const resultado = await provider.buscarCep('01310-100');

    expect(resultado).toEqual(endereco);
  });

  it('não tenta o próximo provider quando o primeiro lança NotFoundError', async () => {
    const primeiro = makeProvider(
      'a',
      vi.fn().mockRejectedValue(new NotFoundError('CEP inexistente')),
    );
    const segundo = makeProvider('b', vi.fn());
    const provider = new FallbackCepProvider([primeiro, segundo]);

    await expect(provider.buscarCep('00000-000')).rejects.toThrow(NotFoundError);
    expect(segundo.buscarCep).not.toHaveBeenCalled();
  });

  it('lança ProviderError quando todos os providers falham', async () => {
    const primeiro = makeProvider('a', vi.fn().mockRejectedValue(new Error('falha a')));
    const segundo = makeProvider('b', vi.fn().mockRejectedValue(new Error('falha b')));
    const provider = new FallbackCepProvider([primeiro, segundo]);

    await expect(provider.buscarCep('01310-100')).rejects.toThrow(ProviderError);
  });
});
