import { describe, expect, it } from 'vitest';
import { formatEndereco } from '../../../src/tools/consultar-cep/format.js';
import { formatCnpj } from '../../../src/tools/consultar-cnpj/format.js';
import { formatBanco, formatListaBancos } from '../../../src/tools/bancos/format.js';

describe('formatEndereco', () => {
  it('inclui coordenadas quando presentes', () => {
    const texto = formatEndereco({
      cep: '01310-100',
      logradouro: 'Av. Paulista',
      bairro: 'Bela Vista',
      cidade: 'São Paulo',
      uf: 'SP',
      latitude: -23.5631,
      longitude: -46.6565,
    });

    expect(texto).toContain('lat -23.5631');
  });

  it('omite coordenadas quando ausentes', () => {
    const texto = formatEndereco({
      cep: '01310-100',
      logradouro: 'Av. Paulista',
      bairro: 'Bela Vista',
      cidade: 'São Paulo',
      uf: 'SP',
    });

    expect(texto).not.toContain('lat');
  });
});

describe('formatCnpj', () => {
  it('inclui o nome fantasia quando presente', () => {
    const texto = formatCnpj({
      cnpj: '11.222.333/0001-81',
      razaoSocial: 'Empresa Exemplo LTDA',
      nomeFantasia: 'Exemplo',
      situacao: 'ATIVA',
      cnae: 'Comércio',
      porte: 'DEMAIS',
      endereco: {
        cep: '01310100',
        logradouro: 'Av. Paulista',
        bairro: 'Bela Vista',
        cidade: 'São Paulo',
        uf: 'SP',
      },
      socios: [],
    });

    expect(texto).toContain('(Exemplo)');
  });
});

describe('formatListaBancos', () => {
  it('retorna mensagem específica para lista vazia', () => {
    expect(formatListaBancos([])).toBe('Nenhum banco encontrado.');
  });

  it('ordena os bancos pelo código', () => {
    const texto = formatListaBancos([
      { codigo: '341', nome: 'Itaú', ispb: '1' },
      { codigo: '001', nome: 'BB', ispb: '2' },
    ]);
    expect(texto.indexOf('001')).toBeLessThan(texto.indexOf('341'));
  });
});

describe('formatBanco', () => {
  it('formata um banco individual', () => {
    expect(formatBanco({ codigo: '341', nome: 'Itaú', ispb: '60701190' })).toBe(
      'Banco 341: Itaú (ISPB 60701190).',
    );
  });
});
