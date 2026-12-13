export interface Endereco {
  cep: string;
  logradouro: string;
  bairro: string;
  cidade: string;
  uf: string;
  ibge?: string;
  latitude?: number;
  longitude?: number;
}

export interface CepProvider {
  readonly nome: string;
  buscarCep(cep: string): Promise<Endereco>;
}

export interface Socio {
  nome: string;
  qualificacao: string;
}

export interface DadosCnpj {
  cnpj: string;
  razaoSocial: string;
  nomeFantasia: string;
  situacao: string;
  cnae: string;
  porte: string;
  endereco: Endereco;
  socios: Socio[];
}

export interface CnpjProvider {
  readonly nome: string;
  buscarCnpj(cnpj: string): Promise<DadosCnpj>;
}

export interface Banco {
  codigo: string;
  nome: string;
  ispb: string;
}

export interface BancoProvider {
  readonly nome: string;
  listarBancos(): Promise<Banco[]>;
  buscarBanco(codigo: string): Promise<Banco>;
}

export interface Feriado {
  data: string;
  nome: string;
  tipo: string;
}

export interface FeriadoProvider {
  readonly nome: string;
  buscarFeriados(ano: number): Promise<Feriado[]>;
}

export interface Municipio {
  nome: string;
  codigoIbge: string;
}

export interface MunicipioProvider {
  readonly nome: string;
  buscarMunicipios(uf: string): Promise<Municipio[]>;
}

export interface DddInfo {
  estado: string;
  cidades: string[];
}

export interface DddProvider {
  readonly nome: string;
  buscarDdd(ddd: string): Promise<DddInfo>;
}

export interface Uf {
  sigla: string;
  nome: string;
  regiao: string;
}

export interface UfProvider {
  readonly nome: string;
  buscarUf(sigla: string): Promise<Uf>;
}
