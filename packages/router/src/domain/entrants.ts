import { z } from 'zod';

export const sexSchema = z.enum(['women', 'men']);
export type Sex = z.infer<typeof sexSchema>;

export const entrantSchema = z.object({
  bib: z.number().int().positive(),
  name: z.string().min(1),
  courseId: z.string().min(1),
  sex: sexSchema,
  age: z.number().int().min(0).max(120),
});
export type Entrant = z.infer<typeof entrantSchema>;
