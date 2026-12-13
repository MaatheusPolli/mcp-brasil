import type { Cache } from '../../infra/cache.js';
import { ProviderError } from '../../domain/errors.js';
import type { Feriado, FeriadoProvider } from '../../providers/types.js';
import { fail, ok, type ToolResult } from '../types.js';
import { formatFeriados } from './format.js';
import type { FeriadosInput } from './schema.js';

export interface FeriadosDeps {
  feriadoProvider: FeriadoProvider;
  cache: Cache<number, Feriado[]>;
}

export function createFeriadosHandler(deps: FeriadosDeps) {
  return async function feriadosHandler({ ano }: FeriadosInput): Promise<ToolResult> {
    try {
      const feriados = await deps.cache.getOrLoad(ano, () =>
        deps.feriadoProvider.buscarFeriados(ano),
      );
      return ok(formatFeriados(ano, feriados), { ano, feriados });
    } catch (error) {
      if (error instanceof ProviderError) {
        return fail(
          `Não foi possível consultar os feriados de ${ano} no momento. Tente novamente em instantes.`,
        );
      }
      throw error;
    }
  };
}
