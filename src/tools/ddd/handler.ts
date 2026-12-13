import type { Cache } from '../../infra/cache.js';
import { NotFoundError, ProviderError } from '../../domain/errors.js';
import type { DddInfo, DddProvider } from '../../providers/types.js';
import { fail, ok, type ToolResult } from '../types.js';
import { formatDdd } from './format.js';
import type { DddInput } from './schema.js';

export interface DddDeps {
  dddProvider: DddProvider;
  cache: Cache<string, DddInfo>;
}

export function createDddHandler(deps: DddDeps) {
  return async function dddHandler({ ddd }: DddInput): Promise<ToolResult> {
    try {
      const info = await deps.cache.getOrLoad(ddd, () => deps.dddProvider.buscarDdd(ddd));
      return ok(formatDdd(ddd, info), { ddd, ...info });
    } catch (error) {
      if (error instanceof NotFoundError) {
        return fail(`DDD "${ddd}" não encontrado.`);
      }
      if (error instanceof ProviderError) {
        return fail(
          `Não foi possível consultar o DDD ${ddd} no momento. Tente novamente em instantes.`,
        );
      }
      throw error;
    }
  };
}
