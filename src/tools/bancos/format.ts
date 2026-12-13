import type { Banco } from '../../providers/types.js';

export function formatBanco(banco: Banco): string {
  return `Banco ${banco.codigo}: ${banco.nome} (ISPB ${banco.ispb}).`;
}

export function formatListaBancos(bancos: Banco[]): string {
  if (bancos.length === 0) return 'Nenhum banco encontrado.';
  const linhas = bancos
    .slice()
    .sort((a, b) => a.codigo.localeCompare(b.codigo))
    .map((banco) => `${banco.codigo} - ${banco.nome}`);
  return `${bancos.length} bancos encontrados:\n${linhas.join('\n')}`;
}
