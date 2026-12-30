import { Cache } from '../../infra/cache.js';
import { cacheTtlMs } from '../../infra/config.js';
import { BrasilApiClient } from '../../providers/brasilapi.client.js';
import type { DadosCnpj } from '../../providers/types.js';
import { createConsultarCnpjHandler } from './handler.js';
import { consultarCnpjShape } from './schema.js';

const CNPJ_CACHE_TTL_MS = 60 * 60 * 1000;
const cacheTtl = cacheTtlMs('CNPJ', CNPJ_CACHE_TTL_MS);

const cnpjProvider = new BrasilApiClient();
const cache = new Cache<string, DadosCnpj>({ ttlMs: cacheTtl });

export const consultarCnpjTool = {
  name: 'consultar_cnpj',
  description:
    'Consulta um CNPJ na Receita Federal (via BrasilAPI) e retorna razão social, nome fantasia, ' +
    'situação cadastral, atividade (CNAE), porte, endereço e sócios. Valida o dígito verificador antes ' +
    'de consultar. Resultado fica em cache por 1h. Use para checar dados cadastrais de uma empresa.',
  inputSchema: consultarCnpjShape,
  handler: createConsultarCnpjHandler({ cnpjProvider, cache }),
};
