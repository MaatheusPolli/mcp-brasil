import { z } from 'zod';

export const feriadosShape = {
  ano: z
    .number()
    .int()
    .min(1900, 'Ano deve ser maior que 1900')
    .max(2199, 'Ano deve ser menor que 2200')
    .describe('Ano de referência para os feriados nacionais, ex.: 2026.'),
};

export const feriadosSchema = z.object(feriadosShape);

export type FeriadosInput = z.infer<typeof feriadosSchema>;
