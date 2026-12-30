import { describe, expect, it, vi } from 'vitest';
import { Cache } from '../../../src/infra/cache.js';
import { NotFoundError } from '../../../src/domain/errors.js';
import { createUfReadCallback } from '../../../src/resources/uf.resource.js';
import type { Uf, UfProvider } from '../../../src/providers/types.js';

function makeProvider(impl: UfProvider['buscarUf']): UfProvider {
  return { nome: 'fake', buscarUf: impl };
}

describe('createUfReadCallback', () => {
  it('retorna o conteúdo JSON da UF', async () => {
    const uf: Uf = { sigla: 'SP', nome: 'São Paulo', regiao: 'Sudeste' };
    const buscarUf = vi.fn().mockResolvedValue(uf);
    const callback = createUfReadCallback(makeProvider(buscarUf), new Cache({ ttlMs: 1000 }));

    const result = await callback(new URL('brasil://uf/SP'), { sigla: 'SP' }, {} as never);

    expect(result.contents[0]?.mimeType).toBe('application/json');
    expect(JSON.parse((result.contents[0] as { text: string }).text)).toEqual(uf);
  });

  it('lança erro legível quando a UF não é encontrada', async () => {
    const buscarUf = vi.fn().mockRejectedValue(new NotFoundError('não encontrada'));
    const callback = createUfReadCallback(makeProvider(buscarUf), new Cache({ ttlMs: 1000 }));

    await expect(callback(new URL('brasil://uf/XX'), { sigla: 'XX' }, {} as never)).rejects.toThrow(
      'UF "XX" não encontrada.',
    );
  });

  it('propaga erros inesperados', async () => {
    const buscarUf = vi.fn().mockRejectedValue(new Error('boom'));
    const callback = createUfReadCallback(makeProvider(buscarUf), new Cache({ ttlMs: 1000 }));

    await expect(callback(new URL('brasil://uf/SP'), { sigla: 'SP' }, {} as never)).rejects.toThrow(
      'boom',
    );
  });

  it('rejeita sigla malformada sem chamar o provider (evita repassar entrada arbitrária à URL externa)', async () => {
    const buscarUf = vi.fn();
    const callback = createUfReadCallback(makeProvider(buscarUf), new Cache({ ttlMs: 1000 }));

    await expect(
      callback(new URL('brasil://uf/xx%2f..%2fsecreto'), { sigla: 'xx/../secreto' }, {} as never),
    ).rejects.toThrow('inválida');
    expect(buscarUf).not.toHaveBeenCalled();
  });

  it('rejeita sigla com apenas 1 letra ou mais de 2 letras', async () => {
    const buscarUf = vi.fn();
    const callback = createUfReadCallback(makeProvider(buscarUf), new Cache({ ttlMs: 1000 }));

    await expect(callback(new URL('brasil://uf/S'), { sigla: 'S' }, {} as never)).rejects.toThrow(
      'inválida',
    );
    await expect(
      callback(new URL('brasil://uf/SPX'), { sigla: 'SPX' }, {} as never),
    ).rejects.toThrow('inválida');
    expect(buscarUf).not.toHaveBeenCalled();
  });
});
