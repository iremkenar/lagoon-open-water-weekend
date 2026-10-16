import { z } from 'zod';

export const demoPath = '/live/demo';
export const demoCourseId = '1500m';
export const expiredCloseCode = 4001;

export const boardEntrySchema = z.object({
  bib: z.number().int().positive(),
  name: z.string(),
  rank: z.number().int().positive(),
  progress: z.number().min(0).max(1),
  finishSeconds: z.number().int().nonnegative().nullable(),
});
export type BoardEntry = z.infer<typeof boardEntrySchema>;

const sequenceSchema = z.number().int().nonnegative();

export const liveMessageSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('hello'), runId: z.string() }),
  z.object({ type: z.literal('update'), seq: sequenceSchema, board: z.array(boardEntrySchema) }),
  z.object({ type: z.literal('done'), seq: sequenceSchema }),
  z.object({ type: z.literal('expired') }),
]);
export type LiveMessage = z.infer<typeof liveMessageSchema>;

export function parseLiveMessage(text: string): LiveMessage | null {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    return null;
  }
  const parsed = liveMessageSchema.safeParse(value);
  return parsed.success ? parsed.data : null;
}
