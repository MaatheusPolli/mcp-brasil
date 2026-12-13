import { NotFoundError, ProviderError } from '../domain/errors.js';
import { logger } from '../infra/logger.js';
import type { CepProvider, Endereco } from './types.js';

/**
 * Tenta cada provider de CEP em ordem; só cai para o próximo em caso de
 * falha de infraestrutura (timeout, HTTP 5xx). Um CEP genuinamente
 * inexistente (NotFoundError) não deve ser mascarado tentando outro provider.
 */
export class FallbackCepProvider implements CepProvider {
  readonly nome = 'fallback-cep';

  constructor(private readonly providers: CepProvider[]) {
    if (providers.length === 0) {
      throw new Error('FallbackCepProvider precisa de ao menos um provider');
    }
  }

  async buscarCep(cep: string): Promise<Endereco> {
    let lastError: unknown;

    for (const provider of this.providers) {
      try {
        return await provider.buscarCep(cep);
      } catch (error) {
        if (error instanceof NotFoundError) throw error;
        lastError = error;
        logger.warn(`Provider de CEP "${provider.nome}" falhou, tentando o próximo`, {
          erro: error instanceof Error ? error.message : String(error),
        });
      }
    }

    throw new ProviderError('Todos os providers de CEP falharam', this.nome, lastError);
  }
}
