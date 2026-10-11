import { z } from 'zod';
import { daySchema, sessionSchema, sessionStart } from '../domain';
import { publicProcedure, router } from '../trpc';

const sessionViewSchema = sessionSchema.safeExtend({
  startsAt: z.iso.datetime({ offset: true }).nullable(),
});

export const scheduleRouter = router({
  list: publicProcedure
    .input(z.object({ day: daySchema.optional() }))
    .output(z.array(sessionViewSchema))
    .query(({ ctx, input }) => {
      const event = ctx.store.getEvent();
      return ctx.store
        .listSessions()
        .filter((s) => input.day === undefined || s.day === input.day)
        .map((s) => ({ ...s, startsAt: sessionStart(event, s) }));
    }),
});
