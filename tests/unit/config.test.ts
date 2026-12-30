import { afterEach, describe, expect, it } from 'vitest';
import { cacheTtlMs, loadConfig } from '../../src/infra/config.js';

const originalEnv = { ...process.env };

afterEach(() => {
  process.env = { ...originalEnv };
});

describe('loadConfig', () => {
  it('usa stdio como transporte padrÃ£o', () => {
    delete process.env.MCP_TRANSPORT;
    expect(loadConfig().transport).toBe('stdio');
  });

  it('aceita transporte http explÃ­cito', () => {
    process.env.MCP_TRANSPORT = 'http';
    expect(loadConfig().transport).toBe('http');
  });

  it('cai para stdio em valor desconhecido', () => {
    process.env.MCP_TRANSPORT = 'websocket';
    expect(loadConfig().transport).toBe('stdio');
  });

  it('lÃª porta e log level do ambiente', () => {
    process.env.MCP_PORT = '8080';
    process.env.LOG_LEVEL = 'debug';
    const config = loadConfig();
    expect(config.port).toBe(8080);
    expect(config.logLevel).toBe('debug');
  });

  it('usa porta padrÃ£o 3000 quando nÃ£o definida', () => {
    delete process.env.MCP_PORT;
    expect(loadConfig().port).toBe(3000);
  });
});

describe('cacheTtlMs', () => {
  it('usa o padrão quando a variável não existe', () => {
    expect(cacheTtlMs('CEP', 1000, {})).toBe(1000);
  });

  it('converte o valor em segundos para milissegundos', () => {
    expect(cacheTtlMs('CNPJ', 1000, { CACHE_TTL_CNPJ: '60' })).toBe(60_000);
  });

  it.each(['', '0', '-5', 'abc', '1.5', 'Infinity'])('ignora o valor inválido "%s"', (valor) => {
    expect(cacheTtlMs('DDD', 1000, { CACHE_TTL_DDD: valor })).toBe(1000);
  });
});
