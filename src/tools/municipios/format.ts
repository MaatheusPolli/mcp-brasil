import type { Municipio } from '../../providers/types.js';

export function formatMunicipios(uf: string, municipios: Municipio[]): string {
  if (municipios.length === 0) return `Nenhum município encontrado para ${uf}.`;
  return `${municipios.length} municípios encontrados em ${uf.toUpperCase()}.`;
}
