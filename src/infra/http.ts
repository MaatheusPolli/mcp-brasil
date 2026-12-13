import pRetry, { AbortError } from 'p-retry';
import { NotFoundError, ProviderError, RateLimitError } from '../domain/errors.js';
import { RateLimiter } from './rate-limit.js';

export interface FetchJsonOptions {
  timeoutMs?: number;
  retries?: number;
  provider: string;
}

// Compartilhado entre todas as chamadas de fetchJson: um bucket de tokens por
// provider, para não abusar das APIs públicas gratuitas usadas pelos clients.
// Exportados só para os testes conseguirem resetar o estado entre casos e
// não depender de um número mágico duplicado (várias tools compartilham o
// mesmo provider, ex. BrasilApiClient, e enchem o mesmo bucket).
export const RATE_LIMIT_CAPACITY = 20;
export const rateLimiter = new RateLimiter(RATE_LIMIT_CAPACITY, 5);

export async function fetchJson<T>(url: string, options: FetchJsonOptions): Promise<T> {
  const { timeoutMs = 5000, retries = 2, provider } = options;

  if (!rateLimiter.tryConsume(provider)) {
    throw new RateLimitError(
      `Muitas requisições para ${provider} em pouco tempo. Aguarde um instante e tente novamente.`,
    );
  }

  return pRetry(
    async () => {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), timeoutMs);

      try {
        const response = await fetch(url, {
          signal: controller.signal,
          headers: { 'User-Agent': 'mcp-brasil (+https://github.com/mcp-brasil)' },
        });

        // Qualquer 4xx (não só 404) indica um identificador inexistente ou uma
        // requisição mal formada — repetir não vai ajudar. Ex.: a BrasilAPI
        // responde 400 para DDD "00" e 404 para um código de banco inválido;
        // o IBGE responde 200 com corpo vazio para UF inexistente (tratado
        // no client específico). Só 5xx/erros de rede justificam retry.
        if (response.status >= 400 && response.status < 500) {
          throw new AbortError(
            new NotFoundError(`Recurso não encontrado em ${provider} (HTTP ${response.status})`),
          );
        }

        if (!response.ok) {
          throw new Error(`HTTP ${response.status} ao consultar ${provider}`);
        }

        return (await response.json()) as T;
      } catch (error) {
        if (error instanceof AbortError) throw error;
        if (error instanceof Error && error.name === 'AbortError') {
          throw new Error(`Timeout ao consultar ${provider}`);
        }
        throw error;
      } finally {
        clearTimeout(timeout);
      }
    },
    { retries, minTimeout: 200, maxTimeout: 1000 },
  ).catch((error: unknown) => {
    if (error instanceof NotFoundError) throw error;
    throw new ProviderError(`Falha ao consultar ${provider}`, provider, error);
  });
}
