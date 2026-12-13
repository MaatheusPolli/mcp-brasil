import { z } from 'zod';

export const consultarCnpjShape = {
  cnpj: z
    .string()
    .min(14, 'CNPJ deve ter 14 dígitos, com ou sem máscara')
    .max(30, 'CNPJ não deve ter mais que 30 caracteres, mesmo com máscara')
    .describe('CNPJ brasileiro, com ou sem máscara (pontos, barra, traço).'),
};

export const consultarCnpjSchema = z.object(consultarCnpjShape);

export type ConsultarCnpjInput = z.infer<typeof consultarCnpjSchema>;
