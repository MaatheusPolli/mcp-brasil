import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { describe, expect, it } from 'vitest';
import { createServer } from '../../src/server/create-server.js';

// Contrato público das tools: qualquer mudança nos JSON Schemas quebra este
// teste e exige revisão antes de atualizar o snapshot (`npx vitest run -u`).
describe('contrato das tools', () => {
  it('mantém os JSON Schemas de entrada', async () => {
    const server = createServer();
    const client = new Client({ name: 'contract-test', version: '1.0.0' });
    const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
    await Promise.all([client.connect(clientTransport), server.connect(serverTransport)]);

    const { tools } = await client.listTools();
    const contrato = Object.fromEntries(tools.map((tool) => [tool.name, tool.inputSchema]));

    expect(contrato).toMatchSnapshot();
    await client.close();
  });
});
