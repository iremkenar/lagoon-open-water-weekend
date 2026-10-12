import { TRPCError } from '@trpc/server';
import { z } from 'zod';
import { ageGroupFor, courseFormat } from '../domain';
import { assertNever } from '../status';
import { publicProcedure, router } from '../trpc';

const startListSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('unpublished'), publishesAt: z.iso.datetime({ offset: true }) }),
  z.object({ kind: z.literal('teams') }),
  z.object({
    kind: z.literal('published'),
    entrants: z.array(
      z.object({ bib: z.number().int().positive(), name: z.string(), ageGroup: z.string() }),
    ),
  }),
]);

export const startListRouter = router({
  byCourse: publicProcedure
    .input(z.object({ courseId: z.string() }))
    .output(startListSchema)
    .query(({ ctx, input }) => {
      const course = ctx.store.listCourses().find((c) => c.id === input.courseId);
      if (course === undefined)
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Unknown course' });
      const publishesAt = ctx.store.getEvent().keyDates.startListsPublished;
      if (ctx.now().getTime() < Date.parse(publishesAt))
        return { kind: 'unpublished' as const, publishesAt };
      const format = courseFormat(course);
      switch (format) {
        case 'teams':
          return { kind: 'teams' as const };
        case 'timed':
        case 'untimed':
          return {
            kind: 'published' as const,
            entrants: ctx.store
              .listEntrants()
              .filter((e) => e.courseId === course.id)
              .sort((a, b) => a.bib - b.bib)
              .map((e) => ({ bib: e.bib, name: e.name, ageGroup: ageGroupFor(e.age, e.sex) })),
          };
        default:
          return assertNever(format);
      }
    }),
});
