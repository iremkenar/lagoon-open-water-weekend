import { resultsRouter } from './routers/results';
import { scheduleRouter } from './routers/schedule';
import { createCallerFactory, router } from './trpc';

export const appRouter = router({
  schedule: scheduleRouter,
  results: resultsRouter,
});

export type AppRouter = typeof appRouter;
export const createCaller = createCallerFactory(appRouter);
