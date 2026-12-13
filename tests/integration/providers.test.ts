import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { http, HttpResponse } from 'msw';
import { NotFoundError, ProviderError } from '../../src/domain/errors.js';
import { rateLimiter } from '../../src/infra/http.js';
import { BrasilApiClient } from '../../src/providers/brasilapi.client.js';
import { FallbackCepProvider } from '../../src/providers/fallback.js';
import { IbgeClient } from '../../src/providers/ibge.client.js';
import { ViaCepProvider } from '../../src/providers/viacep.client.js';
import { mockServer } from './mocks/server.js';

beforeAll(() => mockServer.listen({ onUnhandledRequest: 'error' }));
// O rate limiter é um singleton por provider compartilhado entre chamadas;
// resetamos antes de cada teste para que o número de chamadas de um teste
// não esgote o bucket e derrube o próximo (ex.: vários testes usam "brasilapi").
beforeEach(() => rateLimiter.resetAll());
afterEach(() => mockServer.resetHandlers());
afterAll(() => mockServer.close());

describe('ViaCepProvider', () => {
  it('busca um CEP válido', async () => {
    const provider = new ViaCepProvider();
    const endereco = await provider.buscarCep('01310-100');
    expect(endereco.cidade).toBe('São Paulo');
    expect(endereco.uf).toBe('SP');
  });

  it('lança NotFoundError quando o ViaCEP responde erro:true', async () => {
    const provider = new ViaCepProvider();
    await expect(provider.buscarCep('00000-000')).rejects.toThrow(NotFoundError);
  });
});

describe('BrasilApiClient', () => {
  const client = new BrasilApiClient();

  it('busca um CEP com coordenadas', async () => {
    const endereco = await client.buscarCep('01310-100');
    expect(endereco.logradouro).toBe('Avenida Paulista');
    expect(endereco.latitude).toBeCloseTo(-23.5631);
  });

  it('busca um CNPJ e mapeia sócios', async () => {
    const dados = await client.buscarCnpj('11222333000181');
    expect(dados.razaoSocial).toBe('Empresa Exemplo LTDA');
    expect(dados.socios).toEqual([{ nome: 'Fulano de Tal', qualificacao: 'Sócio-Administrador' }]);
  });

  it('lista bancos e descarta entradas sem código COMPE', async () => {
    const bancos = await client.listarBancos();
    expect(bancos).toHaveLength(1);
    expect(bancos[0]).toEqual({ codigo: '341', nome: 'Itaú Unibanco', ispb: '60701190' });
  });

  it('busca um banco específico', async () => {
    const banco = await client.buscarBanco('341');
    expect(banco.nome).toBe('Itaú Unibanco');
  });

  it('lança NotFoundError para banco inexistente (HTTP 404)', async () => {
    await expect(client.buscarBanco('999')).rejects.toThrow(NotFoundError);
  });

  it('busca feriados de um ano', async () => {
    const feriados = await client.buscarFeriados(2026);
    expect(feriados[0]).toEqual({
      data: '2026-01-01',
      nome: 'Confraternização Universal',
      tipo: 'national',
    });
  });

  it('busca municípios de uma UF', async () => {
    const municipios = await client.buscarMunicipios('sp');
    expect(municipios).toEqual([{ nome: 'São Paulo', codigoIbge: '3550308' }]);
  });

  it('busca DDD válido', async () => {
    const info = await client.buscarDdd('11');
    expect(info).toEqual({ estado: 'SP', cidades: ['São Paulo', 'Osasco'] });
  });

  it('lança NotFoundError para DDD "00" (a API real responde 400, não 404)', async () => {
    await expect(client.buscarDdd('00')).rejects.toThrow(NotFoundError);
  });

  it('lança NotFoundError para DDD bem-formado mas não atribuído (HTTP 404)', async () => {
    await expect(client.buscarDdd('10')).rejects.toThrow(NotFoundError);
  });

  it('lança NotFoundError para CNPJ inexistente (HTTP 404)', async () => {
    mockServer.use(
      http.get('https://brasilapi.com.br/api/cnpj/v1/:cnpj', () =>
        HttpResponse.json({ message: 'CNPJ não encontrado.', type: 'not_found' }, { status: 404 }),
      ),
    );
    await expect(client.buscarCnpj('00000000000000')).rejects.toThrow(NotFoundError);
  });

  it('lança NotFoundError para CEP inexistente na BrasilAPI (HTTP 404)', async () => {
    mockServer.use(
      http.get('https://brasilapi.com.br/api/cep/v2/:cep', () =>
        HttpResponse.json(
          { name: 'CepPromiseError', message: 'CEP não encontrado' },
          { status: 404 },
        ),
      ),
    );
    await expect(client.buscarCep('00000-000')).rejects.toThrow(NotFoundError);
  });
});

describe('IbgeClient', () => {
  it('busca dados de uma UF', async () => {
    const uf = await new IbgeClient().buscarUf('sp');
    expect(uf).toEqual({ sigla: 'SP', nome: 'São Paulo', regiao: 'Sudeste' });
  });

  it('lança NotFoundError para UF inexistente', async () => {
    await expect(new IbgeClient().buscarUf('XX')).rejects.toThrow(NotFoundError);
  });
});

describe('FallbackCepProvider', () => {
  it('usa o primeiro provider quando ele funciona', async () => {
    const provider = new FallbackCepProvider([new ViaCepProvider(), new BrasilApiClient()]);
    const endereco = await provider.buscarCep('01310-100');
    expect(endereco.uf).toBe('SP');
  });

  it('cai para o segundo provider quando o primeiro falha por infraestrutura', async () => {
    mockServer.use(http.get('https://viacep.com.br/ws/:cep/json/', () => HttpResponse.error()));

    const provider = new FallbackCepProvider([new ViaCepProvider(), new BrasilApiClient()]);
    const endereco = await provider.buscarCep('01310-100');

    expect(endereco.logradouro).toBe('Avenida Paulista');
  });

  it('não tenta o próximo provider quando o CEP não existe (NotFoundError)', async () => {
    const provider = new FallbackCepProvider([new ViaCepProvider(), new BrasilApiClient()]);
    await expect(provider.buscarCep('00000-000')).rejects.toThrow(NotFoundError);
  });

  it('lança ProviderError quando todos os providers falham por infraestrutura', async () => {
    mockServer.use(
      http.get('https://viacep.com.br/ws/:cep/json/', () => HttpResponse.error()),
      http.get('https://brasilapi.com.br/api/cep/v2/:cep', () => HttpResponse.error()),
    );

    const provider = new FallbackCepProvider([new ViaCepProvider(), new BrasilApiClient()]);
    await expect(provider.buscarCep('01310-100')).rejects.toThrow(ProviderError);
  });
});
