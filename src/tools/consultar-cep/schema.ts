import { z } from 'zod';

export const consultarCepShape = {
  cep: z
    .string()
    .regex(/^\d{5}-?\d{3}$/, 'CEP deve ter 8 dígitos, com ou sem traço (ex.: 01310-100)')
    .describe('CEP brasileiro, com ou sem traço.'),
};

export const consultarCepSchema = z.object(consultarCepShape);

export type ConsultarCepInput = z.infer<typeof consultarCepSchema>;
