import type { Endereco } from '../../providers/types.js';

export function formatEndereco(endereco: Endereco): string {
  const coordenadas =
    endereco.latitude !== undefined && endereco.longitude !== undefined
      ? ` (lat ${endereco.latitude}, lon ${endereco.longitude})`
      : '';

  return (
    `CEP ${endereco.cep}: ${endereco.logradouro}, ${endereco.bairro}, ` +
    `${endereco.cidade} - ${endereco.uf}${coordenadas}.`
  );
}
