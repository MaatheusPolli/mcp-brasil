import type { Cache } from '../../infra/cache.js';
import { NotFoundError, ProviderError } from '../../domain/errors.js';
import type { Municipio, MunicipioProvider } from '../../providers/types.js';
import { fail, ok, type ToolResult } from '../types.js';
import { formatMunicipios } from './format.js';
import type { MunicipiosInput } from './schema.js';

export interface MunicipiosDeps {
  municipioProvider: MunicipioProvider;
  cache: Cache<string, Municipio[]>;
}

export function createMunicipiosHandler(deps: MunicipiosDeps) {
  return async function municipiosHandler({ uf }: MunicipiosInput): Promise<ToolResult> {
    const ufNormalizada = uf.toUpperCase();

    try {
      const municipios = await deps.cache.getOrLoad(ufNormalizada, () =>
        deps.municipioProvider.buscarMunicipios(ufNormalizada),
      );
      return ok(formatMunicipios(ufNormalizada, municipios), { uf: ufNormalizada, municipios });
    } catch (error) {
      if (error instanceof NotFoundError) {
        return fail(`UF "${uf}" não encontrada.`);
      }
      if (error instanceof ProviderError) {
        return fail(
          `Não foi possível consultar os municípios de ${uf} no momento. Tente novamente em instantes.`,
        );
      }
      throw error;
    }
  };
}
