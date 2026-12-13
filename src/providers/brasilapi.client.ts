import { fetchJson } from '../infra/http.js';
import type {
  Banco,
  BancoProvider,
  CepProvider,
  CnpjProvider,
  DadosCnpj,
  DddInfo,
  DddProvider,
  Endereco,
  Feriado,
  FeriadoProvider,
  Municipio,
  MunicipioProvider,
  Socio,
} from './types.js';

interface BrasilApiCepResponse {
  cep: string;
  state: string;
  city: string;
  neighborhood: string;
  street: string;
  location?: {
    coordinates?: {
      longitude?: string;
      latitude?: string;
    };
  };
}

interface BrasilApiCnpjResponse {
  cnpj: string;
  razao_social: string;
  nome_fantasia: string;
  descricao_situacao_cadastral: string;
  cnae_fiscal_descricao: string;
  porte: string;
  cep: string;
  logradouro: string;
  bairro: string;
  municipio: string;
  uf: string;
  qsa: { nome_socio: string; qualificacao_socio: string }[];
}

interface BrasilApiBancoResponse {
  ispb: string;
  name: string;
  code: number | null;
  fullName: string;
}

interface BrasilApiFeriadoResponse {
  date: string;
  name: string;
  type: string;
}

interface BrasilApiMunicipioResponse {
  nome: string;
  codigo_ibge: string;
}

interface BrasilApiDddResponse {
  state: string;
  cities: string[];
}

/**
 * Client único para a BrasilAPI, que agrega vários domínios de dados
 * públicos (CEP, CNPJ, bancos, feriados, municípios, DDD).
 */
export class BrasilApiClient
  implements
    CepProvider,
    CnpjProvider,
    BancoProvider,
    FeriadoProvider,
    MunicipioProvider,
    DddProvider
{
  readonly nome = 'brasilapi';

  async buscarCep(cep: string): Promise<Endereco> {
    const digitos = cep.replace(/\D/g, '');
    const data = await fetchJson<BrasilApiCepResponse>(
      `https://brasilapi.com.br/api/cep/v2/${digitos}`,
      { provider: this.nome },
    );

    const result: Endereco = {
      cep: data.cep,
      logradouro: data.street,
      bairro: data.neighborhood,
      cidade: data.city,
      uf: data.state,
    };
    const latitude = data.location?.coordinates?.latitude;
    const longitude = data.location?.coordinates?.longitude;
    if (latitude) result.latitude = Number(latitude);
    if (longitude) result.longitude = Number(longitude);
    return result;
  }

  async buscarCnpj(cnpj: string): Promise<DadosCnpj> {
    const digitos = cnpj.replace(/\D/g, '');
    const data = await fetchJson<BrasilApiCnpjResponse>(
      `https://brasilapi.com.br/api/cnpj/v1/${digitos}`,
      { provider: this.nome },
    );

    const socios: Socio[] = data.qsa.map((socio) => ({
      nome: socio.nome_socio,
      qualificacao: socio.qualificacao_socio,
    }));

    return {
      cnpj: data.cnpj,
      razaoSocial: data.razao_social,
      nomeFantasia: data.nome_fantasia,
      situacao: data.descricao_situacao_cadastral,
      cnae: data.cnae_fiscal_descricao,
      porte: data.porte,
      endereco: {
        cep: data.cep,
        logradouro: data.logradouro,
        bairro: data.bairro,
        cidade: data.municipio,
        uf: data.uf,
      },
      socios,
    };
  }

  async listarBancos(): Promise<Banco[]> {
    const data = await fetchJson<BrasilApiBancoResponse[]>(
      'https://brasilapi.com.br/api/banks/v1',
      {
        provider: this.nome,
      },
    );
    return data.filter((banco) => banco.code !== null).map(toBanco);
  }

  async buscarBanco(codigo: string): Promise<Banco> {
    const data = await fetchJson<BrasilApiBancoResponse>(
      `https://brasilapi.com.br/api/banks/v1/${codigo}`,
      { provider: this.nome },
    );
    return toBanco(data);
  }

  async buscarFeriados(ano: number): Promise<Feriado[]> {
    const data = await fetchJson<BrasilApiFeriadoResponse[]>(
      `https://brasilapi.com.br/api/feriados/v1/${ano}`,
      { provider: this.nome },
    );
    return data.map((feriado) => ({
      data: feriado.date,
      nome: feriado.name,
      tipo: feriado.type,
    }));
  }

  async buscarMunicipios(uf: string): Promise<Municipio[]> {
    const data = await fetchJson<BrasilApiMunicipioResponse[]>(
      `https://brasilapi.com.br/api/ibge/municipios/v1/${uf.toUpperCase()}`,
      { provider: this.nome },
    );
    return data.map((municipio) => ({
      nome: municipio.nome,
      codigoIbge: municipio.codigo_ibge,
    }));
  }

  async buscarDdd(ddd: string): Promise<DddInfo> {
    const data = await fetchJson<BrasilApiDddResponse>(
      `https://brasilapi.com.br/api/ddd/v1/${ddd}`,
      { provider: this.nome },
    );
    return { estado: data.state, cidades: data.cities };
  }
}

function toBanco(data: BrasilApiBancoResponse): Banco {
  return {
    codigo: String(data.code ?? ''),
    nome: data.name || data.fullName,
    ispb: data.ispb,
  };
}
