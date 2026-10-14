import { TRPCError } from '@trpc/server';
import { z } from 'zod';
import type { Context } from '../context';
import { entrantSchema, resultSchema } from '../domain';
import { roleProcedure, router } from '../trpc';

function assertCourseExists(ctx: Context, courseId: string): void {
  if (!ctx.store.listCourses().some((c) => c.id === courseId)) {
    throw new TRPCError({ code: 'BAD_REQUEST', message: 'Unknown course' });
  }
}

const organizerOnly = roleProcedure('organizer');
const resultEditors = roleProcedure('organizer', 'timing-operator');

export const editorRouter = router({
  entrants: organizerOnly
    .output(z.array(entrantSchema))
    .query(({ ctx }) => ctx.store.listEntrants()),
  results: resultEditors.output(z.array(resultSchema)).query(({ ctx }) => ctx.store.listResults()),
  updateEntrant: organizerOnly
    .input(entrantSchema)
    .output(entrantSchema)
    .mutation(({ ctx, input }) => {
      assertCourseExists(ctx, input.courseId);
      if (!ctx.store.updateEntrant(input)) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Unknown bib' });
      }
      return input;
    }),
  updateResult: resultEditors
    .input(resultSchema)
    .output(resultSchema)
    .mutation(({ ctx, input }) => {
      assertCourseExists(ctx, input.courseId);
      if (!ctx.store.updateResult(input)) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Unknown bib' });
      }
      return input;
    }),
});
