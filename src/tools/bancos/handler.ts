import type { Cache } from '../../infra/cache.js';
import { NotFoundError, ProviderError } from '../../domain/errors.js';
import type { Banco, BancoProvider } from '../../providers/types.js';
import { fail, ok, type ToolResult } from '../types.js';
import { formatBanco, formatListaBancos } from './format.js';
import type { ConsultarBancoInput } from './schema.js';

export interface BancosDeps {
  bancoProvider: BancoProvider;
  listaCache: Cache<'todos', Banco[]>;
  bancoCache: Cache<string, Banco>;
}

export function createListarBancosHandler(deps: BancosDeps) {
  return async function listarBancosHandler(): Promise<ToolResult> {
    try {
      const bancos = await deps.listaCache.getOrLoad('todos', () =>
        deps.bancoProvider.listarBancos(),
      );
      return ok(formatListaBancos(bancos), { bancos });
    } catch (error) {
      if (error instanceof ProviderError) {
        return fail('Não foi possível listar os bancos no momento. Tente novamente em instantes.');
      }
      throw error;
    }
  };
}

export function createConsultarBancoHandler(deps: BancosDeps) {
  return async function consultarBancoHandler({
    codigo,
  }: ConsultarBancoInput): Promise<ToolResult> {
    const codigoNormalizado = codigo.padStart(3, '0');

    try {
      const banco = await deps.bancoCache.getOrLoad(codigoNormalizado, () =>
        deps.bancoProvider.buscarBanco(codigoNormalizado),
      );
      return ok(formatBanco(banco), { ...banco });
    } catch (error) {
      if (error instanceof NotFoundError) {
        return fail(`Nenhum banco encontrado com o código ${codigo}.`);
      }
      if (error instanceof ProviderError) {
        return fail(
          `Não foi possível consultar o banco ${codigo} no momento. Tente novamente em instantes.`,
        );
      }
      throw error;
    }
  };
}
