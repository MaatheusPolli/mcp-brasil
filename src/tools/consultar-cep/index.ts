import { Cache } from '../../infra/cache.js';
import { cacheTtlMs } from '../../infra/config.js';
import { BrasilApiClient } from '../../providers/brasilapi.client.js';
import { FallbackCepProvider } from '../../providers/fallback.js';
import type { Endereco } from '../../providers/types.js';
import { ViaCepProvider } from '../../providers/viacep.client.js';
import { createConsultarCepHandler } from './handler.js';
import { consultarCepShape } from './schema.js';

const CEP_CACHE_TTL_MS = 24 * 60 * 60 * 1000;
const cacheTtl = cacheTtlMs('CEP', CEP_CACHE_TTL_MS);

const cepProvider = new FallbackCepProvider([new ViaCepProvider(), new BrasilApiClient()]);
const cache = new Cache<string, Endereco>({ ttlMs: cacheTtl });

export const consultarCepTool = {
  name: 'consultar_cep',
  description:
    'Consulta um CEP brasileiro e retorna logradouro, bairro, cidade, UF e código IBGE. ' +
    'Tenta o ViaCEP primeiro e cai para a BrasilAPI se o primeiro falhar. Resultado fica em cache por 24h. ' +
    'Use quando precisar completar um endereço a partir apenas do CEP informado pelo usuário.',
  inputSchema: consultarCepShape,
  handler: createConsultarCepHandler({ cepProvider, cache }),
};
