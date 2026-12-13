import { fetchJson } from '../infra/http.js';
import { NotFoundError } from '../domain/errors.js';
import type { Uf, UfProvider } from './types.js';

interface IbgeEstadoResponse {
  sigla: string;
  nome: string;
  regiao: {
    nome: string;
  };
}

export class IbgeClient implements UfProvider {
  readonly nome = 'ibge';

  async buscarUf(sigla: string): Promise<Uf> {
    // O IBGE responde HTTP 200 com um array vazio (não 404) para uma UF
    // bem-formada mas inexistente, ex.: "XX" — precisa ser tratado aqui.
    const data = await fetchJson<IbgeEstadoResponse | []>(
      `https://servicodados.ibge.gov.br/api/v1/localidades/estados/${sigla.toUpperCase()}`,
      { provider: this.nome },
    );

    if (Array.isArray(data) || !data.regiao) {
      throw new NotFoundError(`UF "${sigla}" não encontrada`);
    }

    return {
      sigla: data.sigla,
      nome: data.nome,
      regiao: data.regiao.nome,
    };
  }
}
