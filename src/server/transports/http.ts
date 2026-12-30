import http, { type IncomingMessage, type ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { createServer } from '../create-server.js';
import { logger } from '../../infra/logger.js';

const MCP_PATH = '/mcp';
const MAX_BODY_BYTES = 1024 * 1024; // 1 MiB é generoso para os payloads das tools deste servidor.

class PayloadTooLargeError extends Error {}

async function readBody(req: IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = [];
  let totalBytes = 0;

  for await (const chunk of req) {
    totalBytes += (chunk as Buffer).length;
    if (totalBytes > MAX_BODY_BYTES) {
      // Não destruímos `req` aqui: como req/res compartilham o mesmo socket,
      // isso impediria de responder com 413 — o socket é encerrado pelo
      // próprio Node após a resposta, já que o corpo não é todo consumido.
      throw new PayloadTooLargeError('Corpo da requisição excede o limite permitido');
    }
    chunks.push(chunk as Buffer);
  }

  const raw = Buffer.concat(chunks).toString('utf8');
  return raw.length > 0 ? JSON.parse(raw) : undefined;
}

async function handleMcpRequest(req: IncomingMessage, res: ServerResponse): Promise<void> {
  // Modo stateless: cada requisição ganha seu próprio server/transport, sem
  // sessão compartilhada. Simples e suficiente para um MCP sem estado entre chamadas.
  const server = createServer();
  const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined });

  res.on('close', () => {
    void transport.close();
    void server.close();
  });

  try {
    await server.connect(transport);
    const body = req.method === 'POST' ? await readBody(req) : undefined;
    await transport.handleRequest(req, res, body);
  } catch (error) {
    logger.error('Falha ao processar requisição MCP', { error: String(error) });
    if (!res.headersSent) {
      if (error instanceof PayloadTooLargeError) {
        res.writeHead(413, { 'Content-Type': 'application/json' });
        res.end(
          JSON.stringify({ error: 'Corpo da requisição excede o limite permitido (1 MiB).' }),
        );
        return;
      }
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Erro interno ao processar a requisição MCP' }));
    }
  }
}

export function startHttpTransport(port: number): Promise<void> {
  const httpServer = http.createServer((req, res) => {
    if (req.url !== MCP_PATH) {
      res.writeHead(404, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: `Rota não encontrada. Use ${MCP_PATH}.` }));
      return;
    }
    void handleMcpRequest(req, res);
  });

  return new Promise((resolve) => {
    httpServer.listen(port, () => {
      // Com porta 0 o sistema escolhe uma livre; informamos a porta real.
      const { port: portaReal } = httpServer.address() as AddressInfo;
      logger.info(
        `Servidor MCP Brasil pronto (transporte HTTP) em http://localhost:${portaReal}${MCP_PATH}`,
      );
      resolve();
    });
  });
}
