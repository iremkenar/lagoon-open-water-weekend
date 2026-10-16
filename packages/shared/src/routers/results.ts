import { TRPCError } from '@trpc/server';
import { z } from 'zod';
import {
  classifyStandings,
  courseFormat,
  listUntimedFinishers,
  orderNonFinishers,
  resultSchema,
} from '../domain';
import { assertNever, resultStatusSchema } from '../status';
import { courseStartedAt } from './course-started';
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
  ageGroup: z.string(),
  status: resultStatusSchema.exclude(['finished']),
});

const finisherListEntrySchema = z.object({
  bib: z.number().int().positive(),
  name: z.string(),
  ageGroup: z.string(),
});

const standingsSchema = z.discriminatedUnion('kind', [
  z.object({
    kind: z.literal('notStarted'),
    startsAt: z.iso.datetime({ offset: true }).nullable(),
  }),
  z.object({
    kind: z.literal('timed'),
    finishers: z.array(standingSchema),
    nonFinishers: z.array(nonFinisherSchema),
  }),
  z.object({ kind: z.literal('untimed'), finishers: z.array(finisherListEntrySchema) }),
  z.object({ kind: z.literal('teams') }),
]);

const courseInput = z.object({ courseId: z.string() });

export const resultsRouter = router({
  list: publicProcedure
    .input(z.object({ courseId: z.string(), status: resultStatusSchema.optional() }))
    .output(z.array(resultSchema))
    .query(({ ctx, input }) =>
      courseStartedAt(ctx, input.courseId).started
        ? ctx.store
            .listResults()
            .filter((r) => r.courseId === input.courseId)
            .filter((r) => input.status === undefined || r.status === input.status)
        : [],
    ),
  standings: publicProcedure
    .input(courseInput)
    .output(standingsSchema)
    .query(({ ctx, input }) => {
      const course = ctx.store.listCourses().find((c) => c.id === input.courseId);
      if (course === undefined)
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Unknown course' });
      const { started, startsAt } = courseStartedAt(ctx, course.id);
      if (!started) return { kind: 'notStarted' as const, startsAt };
      const entrants = ctx.store.listEntrants();
      const format = courseFormat(course);
      switch (format) {
        case 'teams':
          return { kind: 'teams' as const };
        case 'untimed':
          return {
            kind: 'untimed' as const,
            finishers: listUntimedFinishers(entrants, ctx.store.listUntimedFinishers(), course.id),
          };
        case 'timed': {
          const results = ctx.store.listResults().filter((r) => r.courseId === course.id);
          return {
            kind: 'timed' as const,
            finishers: classifyStandings(entrants, results),
            nonFinishers: orderNonFinishers(entrants, results),
          };
        }
        default:
          return assertNever(format);
      }
    }),
});
