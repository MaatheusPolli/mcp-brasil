import { spawn, type ChildProcess } from 'node:child_process';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const PORT = 4123;
const BIN_PATH = path.resolve(__dirname, '../../bin/mcp-brasil.js');

function waitForServerReady(child: ChildProcess): Promise<void> {
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(
      () => reject(new Error('timeout esperando o servidor HTTP subir')),
      5000,
    );
    child.stderr?.on('data', (chunk: Buffer) => {
      if (chunk.toString().includes('transporte HTTP')) {
        clearTimeout(timeout);
        resolve();
      }
    });
  });
}

describe('e2e http', () => {
  let child: ChildProcess;

  beforeAll(async () => {
    child = spawn('node', [BIN_PATH], {
      env: { ...process.env, MCP_TRANSPORT: 'http', MCP_PORT: String(PORT) },
    });
    await waitForServerReady(child);
  });

  afterAll(() => {
    child.kill();
  });

  it('responde ao handshake initialize via POST /mcp', async () => {
    const response = await fetch(`http://localhost:${PORT}/mcp`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json, text/event-stream',
      },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 1,
        method: 'initialize',
        params: {
          protocolVersion: '2025-06-18',
          capabilities: {},
          clientInfo: { name: 'e2e-http-test', version: '1.0.0' },
        },
      }),
    });

    expect(response.status).toBe(200);
    const text = await response.text();
    expect(text).toContain('"serverInfo"');
    expect(text).toContain('"mcp-brasil"');
  });

  it('retorna 404 para rotas desconhecidas', async () => {
    const response = await fetch(`http://localhost:${PORT}/rota-inexistente`);
    expect(response.status).toBe(404);
  });

  it('retorna 413 para um corpo maior que o limite permitido', async () => {
    const corpoGigante = 'x'.repeat(2 * 1024 * 1024); // 2 MiB > limite de 1 MiB
    const response = await fetch(`http://localhost:${PORT}/mcp`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json, text/event-stream',
      },
      body: corpoGigante,
    });

    expect(response.status).toBe(413);
  });
});
