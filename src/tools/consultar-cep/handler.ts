import type { Cache } from '../../infra/cache.js';
import { NotFoundError, ProviderError } from '../../domain/errors.js';
import type { CepProvider, Endereco } from '../../providers/types.js';
import { fail, ok, type ToolResult } from '../types.js';
import { formatEndereco } from './format.js';
import type { ConsultarCepInput } from './schema.js';

export interface ConsultarCepDeps {
  cepProvider: CepProvider;
  cache: Cache<string, Endereco>;
}

export function createConsultarCepHandler(deps: ConsultarCepDeps) {
  return async function consultarCepHandler({ cep }: ConsultarCepInput): Promise<ToolResult> {
    const chave = cep.replace(/\D/g, '');

    try {
      const endereco = await deps.cache.getOrLoad(chave, () => deps.cepProvider.buscarCep(cep));
      return ok(formatEndereco(endereco), { ...endereco });
    } catch (error) {
      if (error instanceof NotFoundError) {
        return fail(error.message);
      }
      if (error instanceof ProviderError) {
        return fail(
          `Não foi possível consultar o CEP ${cep} no momento. Tente novamente em instantes.`,
        );
      }
      throw error;
    }
  };
}
