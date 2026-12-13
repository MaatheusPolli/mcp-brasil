import type { DadosCnpj } from '../../providers/types.js';

export function formatCnpj(dados: DadosCnpj): string {
  const socios =
    dados.socios.length > 0
      ? dados.socios.map((s) => `${s.nome} (${s.qualificacao})`).join('; ')
      : 'nenhum sócio informado';

  return (
    `CNPJ ${dados.cnpj}: ${dados.razaoSocial}` +
    `${dados.nomeFantasia ? ` (${dados.nomeFantasia})` : ''}, ` +
    `situação ${dados.situacao}, porte ${dados.porte}. ` +
    `Atividade: ${dados.cnae}. ` +
    `Endereço: ${dados.endereco.logradouro}, ${dados.endereco.bairro}, ${dados.endereco.cidade} - ${dados.endereco.uf}. ` +
    `Sócios: ${socios}.`
  );
}
