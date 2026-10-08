import type { inferRouterInputs, inferRouterOutputs } from '@trpc/server';
import { resultsRouter } from './routers/results';
import { scheduleRouter } from './routers/schedule';
import { createCallerFactory, router } from './trpc';

export const appRouter = router({
  schedule: scheduleRouter,
  results: resultsRouter,
});

export type AppRouter = typeof appRouter;
// Input and output types for every procedure, inferred from the router. Apps use these
// instead of declaring their own API types.
export type RouterInputs = inferRouterInputs<AppRouter>;
export type RouterOutputs = inferRouterOutputs<AppRouter>;
export const createCaller = createCallerFactory(appRouter);
