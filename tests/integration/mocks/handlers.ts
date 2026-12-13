import { http, HttpResponse } from 'msw';

export const handlers = [
  http.get('https://viacep.com.br/ws/:cep/json/', ({ params }) => {
    const cep = String(params['cep']);
    if (cep === '00000000') {
      return HttpResponse.json({ erro: true });
    }
    return HttpResponse.json({
      cep: '01310-100',
      logradouro: 'Avenida Paulista',
      bairro: 'Bela Vista',
      localidade: 'São Paulo',
      uf: 'SP',
      ibge: '3550308',
    });
  }),

  http.get('https://brasilapi.com.br/api/cep/v2/:cep', () => {
    return HttpResponse.json({
      cep: '01310-100',
      state: 'SP',
      city: 'São Paulo',
      neighborhood: 'Bela Vista',
      street: 'Avenida Paulista',
      location: { coordinates: { longitude: '-46.6565', latitude: '-23.5631' } },
    });
  }),

  http.get('https://brasilapi.com.br/api/cnpj/v1/:cnpj', () => {
    return HttpResponse.json({
      cnpj: '11222333000181',
      razao_social: 'Empresa Exemplo LTDA',
      nome_fantasia: 'Exemplo',
      descricao_situacao_cadastral: 'ATIVA',
      cnae_fiscal_descricao: 'Comércio varejista',
      porte: 'DEMAIS',
      cep: '01310100',
      logradouro: 'Avenida Paulista',
      bairro: 'Bela Vista',
      municipio: 'São Paulo',
      uf: 'SP',
      qsa: [{ nome_socio: 'Fulano de Tal', qualificacao_socio: 'Sócio-Administrador' }],
    });
  }),

  http.get('https://brasilapi.com.br/api/banks/v1', () => {
    return HttpResponse.json([
      { ispb: '60701190', name: 'Itaú Unibanco', code: 341, fullName: 'Itaú Unibanco S.A.' },
      { ispb: '00000000', name: null, code: null, fullName: 'Sem código COMPE' },
    ]);
  }),

  http.get('https://brasilapi.com.br/api/banks/v1/:codigo', ({ params }) => {
    if (params['codigo'] === '999') {
      return new HttpResponse(null, { status: 404 });
    }
    return HttpResponse.json({
      ispb: '60701190',
      name: 'Itaú Unibanco',
      code: 341,
      fullName: 'Itaú Unibanco S.A.',
    });
  }),

  http.get('https://brasilapi.com.br/api/feriados/v1/:ano', () => {
    return HttpResponse.json([
      { date: '2026-01-01', name: 'Confraternização Universal', type: 'national' },
    ]);
  }),

  http.get('https://brasilapi.com.br/api/ibge/municipios/v1/:uf', () => {
    return HttpResponse.json([{ nome: 'São Paulo', codigo_ibge: '3550308' }]);
  }),

  http.get('https://brasilapi.com.br/api/ddd/v1/:ddd', ({ params }) => {
    // A API real responde 400 (não 404) para "00" e 404 para um DDD
    // bem-formado mas não atribuído a nenhum estado, ex.: "10".
    if (params['ddd'] === '00') {
      return HttpResponse.json(
        { message: 'DDD deve conter apenas 2 dígitos', type: 'ddd_error', name: 'DDD_INVALID' },
        { status: 400 },
      );
    }
    if (params['ddd'] === '10') {
      return HttpResponse.json(
        { message: 'DDD não encontrado', type: 'ddd_error', name: 'DDD_NOT_FOUND' },
        { status: 404 },
      );
    }
    return HttpResponse.json({ state: 'SP', cities: ['São Paulo', 'Osasco'] });
  }),

  http.get('https://servicodados.ibge.gov.br/api/v1/localidades/estados/:sigla', ({ params }) => {
    // O IBGE responde 200 com um array vazio para uma UF bem-formada mas
    // inexistente — não 404. Ver src/providers/ibge.client.ts.
    if (params['sigla'] === 'XX') {
      return HttpResponse.json([]);
    }
    return HttpResponse.json({ sigla: 'SP', nome: 'São Paulo', regiao: { nome: 'Sudeste' } });
  }),
];
