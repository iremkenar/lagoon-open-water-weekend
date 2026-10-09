import { z } from 'zod';
import { resultStatusSchema } from './status';

export const daySchema = z.enum(['friday', 'saturday', 'sunday']);
export type Day = z.infer<typeof daySchema>;

export const sessionSchema = z.object({
  id: z.string(),
  day: daySchema,
  // Local start time as HH:MM, or null for items without a fixed time.
  time: z
    .string()
    .regex(/^\d{2}:\d{2}$/)
    .nullable(),
  title: z.string(),
  location: z.string(),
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
