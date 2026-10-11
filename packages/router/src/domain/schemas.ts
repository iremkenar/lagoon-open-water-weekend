import { z } from 'zod';
import { resultStatusSchema } from '../status';
import { localizedTextSchema } from './localized';

export const daySchema = z.enum(['friday', 'saturday', 'sunday']);
export type Day = z.infer<typeof daySchema>;

export const sessionSchema = z.object({
  id: z.string(),
  day: daySchema,
  time: z
    .string()
    .regex(/^([01]\d|2[0-3]):[0-5]\d$/)
    .nullable(),
  title: localizedTextSchema,
  location: localizedTextSchema,
  courseId: z.string().nullable(),
});
export type Session = z.infer<typeof sessionSchema>;

export const resultSchema = z
  .object({
    bib: z.number().int().positive(),
    name: z.string(),
    courseId: z.string(),
    status: resultStatusSchema,
    finishSeconds: z.number().int().nonnegative().nullable(),
  })
  .refine((r) => (r.status === 'finished') === (r.finishSeconds !== null), {
    message: 'A finish time is required for finished results and not allowed for the others',
    path: ['finishSeconds'],
  });
export type Result = z.infer<typeof resultSchema>;
