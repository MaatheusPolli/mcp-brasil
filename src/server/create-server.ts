import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { ufResource } from '../resources/uf.resource.js';
import { tools } from '../tools/registry.js';

// Mantido em sincronia manualmente com "version" no package.json. Evitamos
// ler o package.json em runtime aqui porque o caminho relativo até ele muda
// entre execução via tsx (a partir de src/) e o bundle único gerado pelo
// tsup (a partir de dist/), o que tornaria a resolução do caminho frágil.
export const VERSION = '0.2.1';

export function createServer(): McpServer {
  const server = new McpServer({
    name: 'mcp-brasil',
    version: VERSION,
  });

  for (const tool of tools) {
    server.registerTool(
      tool.name,
      {
        description: tool.description,
        inputSchema: tool.inputSchema,
      },
      // O SDK tipa o callback pelo shape do Zod inferido em cada tool;
      // o cast aqui evita repetir a união de schemas no registry.
      tool.handler as Parameters<typeof server.registerTool>[2],
    );
  }

  server.registerResource(
    ufResource.name,
    ufResource.template,
    ufResource.metadata,
    ufResource.readCallback,
  );

  return server;
}
