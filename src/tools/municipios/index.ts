import { Cache } from '../../infra/cache.js';
import { cacheTtlMs } from '../../infra/config.js';
import { BrasilApiClient } from '../../providers/brasilapi.client.js';
import type { Municipio } from '../../providers/types.js';
import { createMunicipiosHandler } from './handler.js';
import { municipiosShape } from './schema.js';

const MUNICIPIOS_CACHE_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const cacheTtl = cacheTtlMs('MUNICIPIOS', MUNICIPIOS_CACHE_TTL_MS);

const municipioProvider = new BrasilApiClient();
const cache = new Cache<string, Municipio[]>({ ttlMs: cacheTtl });

export const municipiosTool = {
  name: 'consultar_municipios',
  description:
    'Lista os municípios de uma UF brasileira com o respectivo código IBGE. ' +
    'Use para preencher um seletor de cidade dependente do estado escolhido.',
  inputSchema: municipiosShape,
  handler: createMunicipiosHandler({ municipioProvider, cache }),
};
