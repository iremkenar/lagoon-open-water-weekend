import { z } from 'zod';
import { eventSchema, raceWeekend } from '../domain';
import { publicProcedure, router } from '../trpc';

const eventViewSchema = eventSchema.safeExtend({
  raceWeekend: z.object({ first: z.iso.date(), last: z.iso.date() }),
});

export const eventRouter = router({
  get: publicProcedure.output(eventViewSchema).query(({ ctx }) => {
    const event = ctx.store.getEvent();
    return { ...event, raceWeekend: raceWeekend(event) };
  }),
});
