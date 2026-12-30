import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { rateLimiter } from '../../src/infra/http.js';
import { createServer } from '../../src/server/create-server.js';
import { mockServer } from './mocks/server.js';

beforeAll(() => mockServer.listen({ onUnhandledRequest: 'error' }));
beforeEach(() => rateLimiter.resetAll());
afterEach(() => mockServer.resetHandlers());
afterAll(() => mockServer.close());

describe('servidor MCP (InMemoryTransport + APIs mockadas)', () => {
  let client: Client;

  beforeEach(async () => {
    const server = createServer();
    const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
    client = new Client({ name: 'test-client', version: '1.0.0' });
    await Promise.all([client.connect(clientTransport), server.connect(serverTransport)]);
  });

  it('lista todas as tools esperadas com schema', async () => {
    const { tools } = await client.listTools();
    const nomes = tools.map((t) => t.name).sort();

    expect(nomes).toEqual(
      [
        'buscar_ddd',
        'consultar_banco',
        'consultar_cep',
        'consultar_cnpj',
        'consultar_municipios',
        'feriados',
        'listar_bancos',
        'validar_documento',
      ].sort(),
    );

    const cepTool = tools.find((t) => t.name === 'consultar_cep');
    expect(cepTool?.inputSchema.properties).toHaveProperty('cep');
  });

  it('consultar_cep retorna o endereço via ViaCEP mockado', async () => {
    const result = await client.callTool({
      name: 'consultar_cep',
      arguments: { cep: '01310-100' },
    });
    expect(result.isError).toBeFalsy();
    expect((result.structuredContent as { uf: string }).uf).toBe('SP');
  });

  it('consultar_cnpj valida e retorna dados via BrasilAPI mockada', async () => {
    const result = await client.callTool({
      name: 'consultar_cnpj',
      arguments: { cnpj: '11.222.333/0001-81' },
    });
    expect(result.isError).toBeFalsy();
    expect((result.structuredContent as { razaoSocial: string }).razaoSocial).toBe(
      'Empresa Exemplo LTDA',
    );
  });

  it('listar_bancos retorna a lista via BrasilAPI mockada', async () => {
    const result = await client.callTool({ name: 'listar_bancos', arguments: {} });
    expect(result.isError).toBeFalsy();
  });

  it('feriados retorna a lista do ano via BrasilAPI mockada', async () => {
    const result = await client.callTool({ name: 'feriados', arguments: { ano: 2026 } });
    expect(result.isError).toBeFalsy();
  });

  it('lê o resource brasil://uf/SP via IBGE mockado', async () => {
    const result = await client.readResource({ uri: 'brasil://uf/SP' });
    const conteudo = JSON.parse((result.contents[0] as { text: string }).text);
    expect(conteudo).toEqual({ sigla: 'SP', nome: 'São Paulo', regiao: 'Sudeste' });
  });

  it('validar_documento funciona offline, sem qualquer chamada de rede', async () => {
    const result = await client.callTool({
      name: 'validar_documento',
      arguments: { documento: '111.444.777-35' },
    });
    expect(result.isError).toBeFalsy();
    expect((result.structuredContent as { valido: boolean }).valido).toBe(true);
  });
});
