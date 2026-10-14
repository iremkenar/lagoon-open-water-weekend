import { TRPCError } from '@trpc/server';
import { z } from 'zod';
import type { Context } from '../context';
import { entrantSchema, resultSchema } from '../domain';
import { operatorProcedure, router } from '../trpc';

function assertCourseExists(ctx: Context, courseId: string): void {
  if (!ctx.store.listCourses().some((c) => c.id === courseId)) {
    throw new TRPCError({ code: 'BAD_REQUEST', message: 'Unknown course' });
  }
}

export const editorRouter = router({
  entrants: operatorProcedure
    .output(z.array(entrantSchema))
    .query(({ ctx }) => ctx.store.listEntrants()),
  results: operatorProcedure
    .output(z.array(resultSchema))
    .query(({ ctx }) => ctx.store.listResults()),
  updateEntrant: operatorProcedure
    .input(entrantSchema)
    .output(entrantSchema)
    .mutation(({ ctx, input }) => {
      assertCourseExists(ctx, input.courseId);
      if (!ctx.store.updateEntrant(input)) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Unknown bib' });
      }
      return input;
    }),
  updateResult: operatorProcedure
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
