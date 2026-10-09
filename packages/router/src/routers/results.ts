import { z } from 'zod';
import { resultSchema } from '../domain';
import { resultStatusSchema } from '../status';
import { publicProcedure, router } from '../trpc';

export const resultsRouter = router({
  list: publicProcedure
    .input(z.object({ courseId: z.string(), status: resultStatusSchema.optional() }))
    .output(z.array(resultSchema))
    .query(({ ctx, input }) =>
      ctx.store
        .listResults()
        .filter((r) => r.courseId === input.courseId)
        .filter((r) => input.status === undefined || r.status === input.status),
    ),
});
