import { z } from 'zod';

export const municipiosShape = {
  uf: z
    .string()
    .regex(/^[A-Za-z]{2}$/, 'UF deve ter exatamente 2 letras, ex.: "SP"')
    .describe('Sigla da unidade federativa, ex.: "SP", "RJ", "MG".'),
};

export const municipiosSchema = z.object(municipiosShape);

export type MunicipiosInput = z.infer<typeof municipiosSchema>;
