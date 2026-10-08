import { z } from 'zod';
import { daySchema, sessionSchema } from '../domain';
import { publicProcedure, router } from '../trpc';

export const scheduleRouter = router({
  list: publicProcedure
    .input(z.object({ day: daySchema.optional() }))
    .output(z.array(sessionSchema))
    .query(({ ctx, input }) => {
      const sessions = ctx.store.listSessions();
      return input.day === undefined ? sessions : sessions.filter((s) => s.day === input.day);
    }),
});
