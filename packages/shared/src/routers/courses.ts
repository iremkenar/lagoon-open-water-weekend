import { TRPCError } from '@trpc/server';
import { z } from 'zod';
import { courseViewSchema, toCourseView } from '../domain';
import { publicProcedure, router } from '../trpc';

export const coursesRouter = router({
  list: publicProcedure.output(z.array(courseViewSchema)).query(({ ctx }) => {
    const event = ctx.store.getEvent();
    const sessions = ctx.store.listSessions();
    const now = ctx.now();
    return ctx.store.listCourses().map((course) => toCourseView(course, event, sessions, now));
  }),
  byId: publicProcedure
    .input(z.object({ courseId: z.string().min(1) }))
    .output(courseViewSchema)
    .query(({ ctx, input }) => {
      const course = ctx.store.listCourses().find((c) => c.id === input.courseId);
      if (course === undefined)
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Unknown course' });
      return toCourseView(course, ctx.store.getEvent(), ctx.store.listSessions(), ctx.now());
    }),
});
