import type { Feriado } from '../../providers/types.js';

export function formatFeriados(ano: number, feriados: Feriado[]): string {
  if (feriados.length === 0) return `Nenhum feriado encontrado para ${ano}.`;
  const linhas = feriados.map((f) => `${f.data} - ${f.nome} (${f.tipo})`);
  return `Feriados nacionais de ${ano}:\n${linhas.join('\n')}`;
}
