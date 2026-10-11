import { z } from 'zod';
import { classifyStandings, orderNonFinishers, resultSchema } from '../domain';
import { resultStatusSchema } from '../status';
import { publicProcedure, router } from '../trpc';

const standingSchema = z.object({
  bib: z.number().int().positive(),
  name: z.string(),
  finishSeconds: z.number().int().nonnegative(),
  rank: z.number().int().positive(),
  secondsBehind: z.number().int().nonnegative(),
  ageGroup: z.string(),
  ageGroupRank: z.number().int().positive(),
  medal: z.boolean(),
  plaque: z.boolean(),
});

const nonFinisherSchema = z.object({
  bib: z.number().int().positive(),
  name: z.string(),
  status: resultStatusSchema.exclude(['finished']),
});

const courseInput = z.object({ courseId: z.string() });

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
  standings: publicProcedure
    .input(courseInput)
    .output(
      z.object({
        finishers: z.array(standingSchema),
        nonFinishers: z.array(nonFinisherSchema),
      }),
    )
    .query(({ ctx, input }) => {
      const results = ctx.store.listResults().filter((r) => r.courseId === input.courseId);
      return {
        finishers: classifyStandings(ctx.store.listEntrants(), results),
        nonFinishers: orderNonFinishers(results),
      };
    }),
});
