import { z } from 'zod';

export const listarBancosShape = {};

export const consultarBancoShape = {
  codigo: z
    .string()
    .regex(/^\d{1,3}$/, 'Código do banco (COMPE) deve ter até 3 dígitos')
    .describe('Código COMPE do banco, ex.: "001" para Banco do Brasil ou "341" para Itaú.'),
};

export const consultarBancoSchema = z.object(consultarBancoShape);

export type ConsultarBancoInput = z.infer<typeof consultarBancoSchema>;
