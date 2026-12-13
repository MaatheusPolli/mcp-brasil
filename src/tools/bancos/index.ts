import { Cache } from '../../infra/cache.js';
import { BrasilApiClient } from '../../providers/brasilapi.client.js';
import type { Banco } from '../../providers/types.js';
import { createConsultarBancoHandler, createListarBancosHandler } from './handler.js';
import { consultarBancoShape, listarBancosShape } from './schema.js';

const BANCOS_CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000;

const bancoProvider = new BrasilApiClient();
const listaCache = new Cache<'todos', Banco[]>({ ttlMs: BANCOS_CACHE_TTL_MS, max: 1 });
const bancoCache = new Cache<string, Banco>({ ttlMs: BANCOS_CACHE_TTL_MS });
const deps = { bancoProvider, listaCache, bancoCache };

export const listarBancosTool = {
  name: 'listar_bancos',
  description:
    'Lista todos os bancos brasileiros registrados no Banco Central, com código COMPE, nome e ISPB. ' +
    'Resultado fica em cache por 7 dias. Use para exibir um seletor de bancos ou buscar pelo nome.',
  inputSchema: listarBancosShape,
  handler: createListarBancosHandler(deps),
};

export const consultarBancoTool = {
  name: 'consultar_banco',
  description:
    'Consulta um banco brasileiro pelo código COMPE (ex.: "001", "341") e retorna nome e ISPB. ' +
    'Resultado fica em cache por 7 dias.',
  inputSchema: consultarBancoShape,
  handler: createConsultarBancoHandler(deps),
};
