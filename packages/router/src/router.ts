import type { inferRouterInputs, inferRouterOutputs } from '@trpc/server';
import { coursesRouter } from './routers/courses';
import { editorRouter } from './routers/editor';
import { eventRouter } from './routers/event';
import { resultsRouter } from './routers/results';
import { scheduleRouter } from './routers/schedule';
import { startListRouter } from './routers/start-list';
import { createCallerFactory, router } from './trpc';

export const appRouter = router({
  event: eventRouter,
  courses: coursesRouter,
  schedule: scheduleRouter,
  results: resultsRouter,
  startList: startListRouter,
  editor: editorRouter,
});

export type AppRouter = typeof appRouter;
export type RouterInputs = inferRouterInputs<AppRouter>;
export type RouterOutputs = inferRouterOutputs<AppRouter>;
export const createCaller = createCallerFactory(appRouter);
