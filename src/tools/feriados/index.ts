import { Cache } from '../../infra/cache.js';
import { cacheTtlMs } from '../../infra/config.js';
import { BrasilApiClient } from '../../providers/brasilapi.client.js';
import type { Feriado } from '../../providers/types.js';
import { createFeriadosHandler } from './handler.js';
import { feriadosShape } from './schema.js';

const FERIADOS_CACHE_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const cacheTtl = cacheTtlMs('FERIADOS', FERIADOS_CACHE_TTL_MS);

const feriadoProvider = new BrasilApiClient();
const cache = new Cache<number, Feriado[]>({ ttlMs: cacheTtl });

export const feriadosTool = {
  name: 'feriados',
  description:
    'Lista os feriados nacionais brasileiros de um ano específico (data, nome e tipo). ' +
    'Use para calcular prazos de entrega, cobrança ou planejamento que precisem descontar feriados.',
  inputSchema: feriadosShape,
  handler: createFeriadosHandler({ feriadoProvider, cache }),
};
