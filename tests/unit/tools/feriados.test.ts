import { describe, expect, it, vi } from 'vitest';
import { Cache } from '../../../src/infra/cache.js';
import { ProviderError } from '../../../src/domain/errors.js';
import { createFeriadosHandler } from '../../../src/tools/feriados/handler.js';
import type { Feriado, FeriadoProvider } from '../../../src/providers/types.js';

function makeProvider(impl: FeriadoProvider['buscarFeriados']): FeriadoProvider {
  return { nome: 'fake', buscarFeriados: impl };
}

const feriados: Feriado[] = [
  { data: '2026-01-01', nome: 'Confraternização Universal', tipo: 'national' },
];

describe('feriadosHandler', () => {
  it('retorna os feriados formatados', async () => {
    const buscarFeriados = vi.fn().mockResolvedValue(feriados);
    const handler = createFeriadosHandler({
      feriadoProvider: makeProvider(buscarFeriados),
      cache: new Cache({ ttlMs: 1000 }),
    });

    const result = await handler({ ano: 2026 });

    expect(result.isError).toBeUndefined();
    expect(result.structuredContent).toEqual({ ano: 2026, feriados });
    expect(result.content[0]?.text).toContain('Confraternização Universal');
  });

  it('usa cache por ano', async () => {
    const buscarFeriados = vi.fn().mockResolvedValue(feriados);
    const handler = createFeriadosHandler({
      feriadoProvider: makeProvider(buscarFeriados),
      cache: new Cache({ ttlMs: 1000 }),
    });

    await handler({ ano: 2026 });
    await handler({ ano: 2026 });

    expect(buscarFeriados).toHaveBeenCalledTimes(1);
  });

  it('retorna erro amigável em falha de provider', async () => {
    const buscarFeriados = vi.fn().mockRejectedValue(new ProviderError('falhou', 'brasilapi'));
    const handler = createFeriadosHandler({
      feriadoProvider: makeProvider(buscarFeriados),
      cache: new Cache({ ttlMs: 1000 }),
    });

    const result = await handler({ ano: 2026 });

    expect(result.isError).toBe(true);
  });

  it('propaga erros inesperados', async () => {
    const buscarFeriados = vi.fn().mockRejectedValue(new Error('boom'));
    const handler = createFeriadosHandler({
      feriadoProvider: makeProvider(buscarFeriados),
      cache: new Cache({ ttlMs: 1000 }),
    });

    await expect(handler({ ano: 2026 })).rejects.toThrow('boom');
  });

  it('formata mensagem para lista vazia de feriados', async () => {
    const buscarFeriados = vi.fn().mockResolvedValue([]);
    const handler = createFeriadosHandler({
      feriadoProvider: makeProvider(buscarFeriados),
      cache: new Cache({ ttlMs: 1000 }),
    });

    const result = await handler({ ano: 1999 });

    expect(result.content[0]?.text).toContain('Nenhum feriado encontrado');
  });
});
