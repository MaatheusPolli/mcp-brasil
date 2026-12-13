import { loadConfig } from './infra/config.js';
import { logger } from './infra/logger.js';
import { createServer } from './server/create-server.js';
import { startHttpTransport } from './server/transports/http.js';
import { startStdioTransport } from './server/transports/stdio.js';

async function main(): Promise<void> {
  const config = loadConfig();

  if (config.transport === 'http') {
    await startHttpTransport(config.port);
    return;
  }

  const server = createServer();
  await startStdioTransport(server);
}

main().catch((error: unknown) => {
  logger.error('Falha ao iniciar o servidor', { error: String(error) });
  process.exit(1);
});
