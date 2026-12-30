export type Transport = 'stdio' | 'http';

function parseTransport(value: string | undefined): Transport {
  return value === 'http' ? 'http' : 'stdio';
}

export type CacheName = 'CEP' | 'CNPJ' | 'BANCOS' | 'FERIADOS' | 'MUNICIPIOS' | 'DDD' | 'UF';

/** TTL de cache: `CACHE_TTL_<NOME>` em segundos inteiros; valor inválido usa o padrão. */
export function cacheTtlMs(
  name: CacheName,
  defaultMs: number,
  env: NodeJS.ProcessEnv = process.env,
): number {
  const seconds = Number(env[`CACHE_TTL_${name}`]);
  // TTL 0 no lru-cache significa "nunca expira", por isso exigimos valor positivo.
  return Number.isInteger(seconds) && seconds > 0 ? seconds * 1000 : defaultMs;
}

export function loadConfig() {
  return {
    transport: parseTransport(process.env.MCP_TRANSPORT),
    port: Number(process.env.MCP_PORT ?? 3000),
    logLevel: process.env.LOG_LEVEL ?? 'info',
  };
}
