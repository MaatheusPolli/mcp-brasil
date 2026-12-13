import { describe, expect, it, vi } from 'vitest';
import { Cache } from '../../../src/infra/cache.js';
import { NotFoundError, ProviderError } from '../../../src/domain/errors.js';
import { createMunicipiosHandler } from '../../../src/tools/municipios/handler.js';
import type { Municipio, MunicipioProvider } from '../../../src/providers/types.js';

function makeProvider(impl: MunicipioProvider['buscarMunicipios']): MunicipioProvider {
  return { nome: 'fake', buscarMunicipios: impl };
}

const municipios: Municipio[] = [{ nome: 'São Paulo', codigoIbge: '3550308' }];

describe('municipiosHandler', () => {
  it('retorna os municípios da UF, normalizando para maiúsculas', async () => {
    const buscarMunicipios = vi.fn().mockResolvedValue(municipios);
    const handler = createMunicipiosHandler({
      municipioProvider: makeProvider(buscarMunicipios),
      cache: new Cache({ ttlMs: 1000 }),
    });

    const result = await handler({ uf: 'sp' });

    expect(result.isError).toBeUndefined();
    expect(result.structuredContent).toEqual({ uf: 'SP', municipios });
    expect(buscarMunicipios).toHaveBeenCalledWith('SP');
  });

  it('retorna erro amigável para UF inexistente', async () => {
    const buscarMunicipios = vi.fn().mockRejectedValue(new NotFoundError('não encontrada'));
    const handler = createMunicipiosHandler({
      municipioProvider: makeProvider(buscarMunicipios),
      cache: new Cache({ ttlMs: 1000 }),
    });

    const result = await handler({ uf: 'XX' });

    expect(result.isError).toBe(true);
    expect(result.content[0]?.text).toContain('não encontrada');
  });

  it('retorna erro amigável em falha de provider', async () => {
    const buscarMunicipios = vi.fn().mockRejectedValue(new ProviderError('falhou', 'brasilapi'));
    const handler = createMunicipiosHandler({
      municipioProvider: makeProvider(buscarMunicipios),
      cache: new Cache({ ttlMs: 1000 }),
    });

    const result = await handler({ uf: 'SP' });

    expect(result.isError).toBe(true);
  });

  it('propaga erros inesperados', async () => {
    const buscarMunicipios = vi.fn().mockRejectedValue(new Error('boom'));
    const handler = createMunicipiosHandler({
      municipioProvider: makeProvider(buscarMunicipios),
      cache: new Cache({ ttlMs: 1000 }),
    });

    await expect(handler({ uf: 'SP' })).rejects.toThrow('boom');
  });

  it('formata mensagem para lista vazia de municípios', async () => {
    const buscarMunicipios = vi.fn().mockResolvedValue([]);
    const handler = createMunicipiosHandler({
      municipioProvider: makeProvider(buscarMunicipios),
      cache: new Cache({ ttlMs: 1000 }),
    });

    const result = await handler({ uf: 'SP' });

    expect(result.content[0]?.text).toContain('Nenhum município encontrado');
  });
});
