import { z } from 'zod';

export const dddShape = {
  ddd: z
    .string()
    .regex(/^\d{2}$/, 'DDD deve ter exatamente 2 dígitos, ex.: "11"')
    .describe('Código DDD brasileiro de 2 dígitos, ex.: "11", "21".'),
};

export const dddSchema = z.object(dddShape);

export type DddInput = z.infer<typeof dddSchema>;
