import { ResourceTemplate } from '@modelcontextprotocol/sdk/server/mcp.js';
import type { ReadResourceTemplateCallback } from '@modelcontextprotocol/sdk/server/mcp.js';
import { NotFoundError } from '../domain/errors.js';
import { Cache } from '../infra/cache.js';
import { cacheTtlMs } from '../infra/config.js';
import { IbgeClient } from '../providers/ibge.client.js';
import type { Uf, UfProvider } from '../providers/types.js';

const UF_CACHE_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const cacheTtl = cacheTtlMs('UF', UF_CACHE_TTL_MS);

export const ufResourceTemplate = new ResourceTemplate('brasil://uf/{sigla}', {
  list: undefined,
});

export function createUfReadCallback(
  ufProvider: UfProvider,
  cache: Cache<string, Uf>,
): ReadResourceTemplateCallback {
  return async (uri, variables) => {
    const sigla = String(variables['sigla']).toUpperCase();

    // O SDK não valida o formato de variáveis de resource template (diferente
    // dos schemas Zod das tools), então validamos aqui antes de repassar o
    // valor para a URL da API do IBGE.
    if (!/^[A-Z]{2}$/.test(sigla)) {
      throw new Error(`UF "${sigla}" inválida: use a sigla de 2 letras, ex.: "SP".`);
    }

    try {
      const uf = await cache.getOrLoad(sigla, () => ufProvider.buscarUf(sigla));
      return {
        contents: [
          {
            uri: uri.href,
            mimeType: 'application/json',
            text: JSON.stringify(uf),
          },
        ],
      };
    } catch (error) {
      if (error instanceof NotFoundError) {
        throw new Error(`UF "${sigla}" não encontrada.`);
      }
      throw error;
    }
  };
}

const ufProvider = new IbgeClient();
const cache = new Cache<string, Uf>({ ttlMs: cacheTtl });

export const ufResource = {
  name: 'uf',
  template: ufResourceTemplate,
  metadata: {
    title: 'Dados de uma UF brasileira',
    description: 'Retorna sigla, nome e região de uma unidade federativa (ex.: brasil://uf/SP).',
    mimeType: 'application/json',
  },
  readCallback: createUfReadCallback(ufProvider, cache),
};
