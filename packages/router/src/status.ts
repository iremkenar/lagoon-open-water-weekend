import { z } from 'zod';

export const resultStatusSchema = z.enum(['finished', 'DNF', 'DNS', 'DSQ']);
export type ResultStatus = z.infer<typeof resultStatusSchema>;
