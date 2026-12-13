import { consultarBancoTool, listarBancosTool } from './bancos/index.js';
import { consultarCepTool } from './consultar-cep/index.js';
import { consultarCnpjTool } from './consultar-cnpj/index.js';
import { dddTool } from './ddd/index.js';
import { feriadosTool } from './feriados/index.js';
import { municipiosTool } from './municipios/index.js';
import { validarDocumentoTool } from './validar-documento/index.js';

export const tools = [
  validarDocumentoTool,
  consultarCepTool,
  consultarCnpjTool,
  listarBancosTool,
  consultarBancoTool,
  feriadosTool,
  municipiosTool,
  dddTool,
] as const;
