import { fetchJson } from '../infra/http.js';
import { NotFoundError } from '../domain/errors.js';
import type { CepProvider, Endereco } from './types.js';

interface ViaCepResponse {
  cep: string;
  logradouro: string;
  bairro: string;
  localidade: string;
  uf: string;
  ibge: string;
  erro?: boolean;
}

export class ViaCepProvider implements CepProvider {
  readonly nome = 'viacep';

  async buscarCep(cep: string): Promise<Endereco> {
    const digitos = cep.replace(/\D/g, '');
    const data = await fetchJson<ViaCepResponse>(`https://viacep.com.br/ws/${digitos}/json/`, {
      provider: this.nome,
    });

    if (data.erro) {
      throw new NotFoundError(`CEP ${cep} não encontrado`);
    }

    return {
      cep: data.cep,
      logradouro: data.logradouro,
      bairro: data.bairro,
      cidade: data.localidade,
      uf: data.uf,
      ibge: data.ibge,
    };
  }
}
