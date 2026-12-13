import { describe, expect, it } from 'vitest';
import { consultarCnpjSchema } from '../../../src/tools/consultar-cnpj/schema.js';
import { validarDocumentoSchema } from '../../../src/tools/validar-documento/schema.js';

describe('limites de tamanho dos schemas de entrada', () => {
  it('consultar_cnpj rejeita strings absurdamente longas', () => {
    const resultado = consultarCnpjSchema.safeParse({ cnpj: '1'.repeat(10_000) });
    expect(resultado.success).toBe(false);
  });

  it('consultar_cnpj aceita um CNPJ mascarado normal', () => {
    const resultado = consultarCnpjSchema.safeParse({ cnpj: '11.222.333/0001-81' });
    expect(resultado.success).toBe(true);
  });

  it('validar_documento rejeita strings absurdamente longas', () => {
    const resultado = validarDocumentoSchema.safeParse({ documento: 'a'.repeat(10_000) });
    expect(resultado.success).toBe(false);
  });

  it('validar_documento aceita um CPF mascarado normal', () => {
    const resultado = validarDocumentoSchema.safeParse({ documento: '111.444.777-35' });
    expect(resultado.success).toBe(true);
  });
});
