import type { Cache } from '../../infra/cache.js';
import { detectarTipoDocumento, validarCnpj } from '../../domain/documentos.js';
import { NotFoundError, ProviderError } from '../../domain/errors.js';
import type { CnpjProvider, DadosCnpj } from '../../providers/types.js';
import { fail, ok, type ToolResult } from '../types.js';
import { formatCnpj } from './format.js';
import type { ConsultarCnpjInput } from './schema.js';

export interface ConsultarCnpjDeps {
  cnpjProvider: CnpjProvider;
  cache: Cache<string, DadosCnpj>;
}

export function createConsultarCnpjHandler(deps: ConsultarCnpjDeps) {
  return async function consultarCnpjHandler({ cnpj }: ConsultarCnpjInput): Promise<ToolResult> {
    if (detectarTipoDocumento(cnpj) !== 'CNPJ') {
      return fail(`"${cnpj}" não tem 14 dígitos, portanto não é um CNPJ válido.`);
    }
    if (!validarCnpj(cnpj)) {
      return fail(`CNPJ ${cnpj} tem dígito verificador inválido.`);
    }

    const chave = cnpj.replace(/\D/g, '');

    try {
      const dados = await deps.cache.getOrLoad(chave, () => deps.cnpjProvider.buscarCnpj(cnpj));
      return ok(formatCnpj(dados), { ...dados });
    } catch (error) {
      if (error instanceof NotFoundError) {
        return fail(error.message);
      }
      if (error instanceof ProviderError) {
        return fail(
          `Não foi possível consultar o CNPJ ${cnpj} no momento. Tente novamente em instantes.`,
        );
      }
      throw error;
    }
  };
}
