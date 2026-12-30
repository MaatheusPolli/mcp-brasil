import { spawn, type ChildProcess } from 'node:child_process';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const BIN_PATH = path.resolve(__dirname, '../../bin/mcp-brasil.js');

// Sem prazo próprio: a subida termina com o log de "pronto" (que informa a porta
// sorteada pelo sistema) ou com o processo saindo. O limite é o do hook.
function waitForServerPort(child: ChildProcess): Promise<number> {
  return new Promise((resolve, reject) => {
    let stderr = '';
    child.stderr?.on('data', (chunk: Buffer) => {
      stderr += chunk.toString();
      const porta = /http:\/\/localhost:(\d+)\/mcp/.exec(stderr)?.[1];
      if (porta) resolve(Number(porta));
    });
    child.once('error', reject);
    child.once('exit', (code) =>
      reject(new Error(`servidor HTTP saiu com código ${code}: ${stderr}`)),
    );
  });
}

describe('e2e http', () => {
  let child: ChildProcess;
  let port: number;

  beforeAll(async () => {
    child = spawn('node', [BIN_PATH], {
      env: { ...process.env, MCP_TRANSPORT: 'http', MCP_PORT: '0', LOG_LEVEL: 'info' },
    });
    port = await waitForServerPort(child);
  }, 60_000);

  afterAll(() => {
    child.kill();
  });

  it('responde ao handshake initialize via POST /mcp', async () => {
    const response = await fetch(`http://localhost:${port}/mcp`, {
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
    const response = await fetch(`http://localhost:${port}/rota-inexistente`);
    expect(response.status).toBe(404);
  });

  it('retorna 413 para um corpo maior que o limite permitido', async () => {
    const corpoGigante = 'x'.repeat(2 * 1024 * 1024); // 2 MiB > limite de 1 MiB
    const response = await fetch(`http://localhost:${port}/mcp`, {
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
