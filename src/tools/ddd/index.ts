import { Cache } from '../../infra/cache.js';
import { cacheTtlMs } from '../../infra/config.js';
import { BrasilApiClient } from '../../providers/brasilapi.client.js';
import type { DddInfo } from '../../providers/types.js';
import { createDddHandler } from './handler.js';
import { dddShape } from './schema.js';

const DDD_CACHE_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const cacheTtl = cacheTtlMs('DDD', DDD_CACHE_TTL_MS);

const dddProvider = new BrasilApiClient();
const cache = new Cache<string, DddInfo>({ ttlMs: cacheTtl });

export const dddTool = {
  name: 'buscar_ddd',
  description:
    'Consulta um DDD brasileiro e retorna o estado e a lista de cidades atendidas por ele. ' +
    'Use para validar ou sugerir o estado a partir do DDD de um telefone.',
  inputSchema: dddShape,
  handler: createDddHandler({ dddProvider, cache }),
};
