import type { DddInfo } from '../../providers/types.js';

export function formatDdd(ddd: string, info: DddInfo): string {
  return `DDD ${ddd}: estado ${info.estado}, ${info.cidades.length} cidades atendidas.`;
}
