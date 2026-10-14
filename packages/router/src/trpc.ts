import { initTRPC, TRPCError } from '@trpc/server';
import type { Context } from './context';

const t = initTRPC.context<Context>().create();

function sameToken(expected: string, presented: string): boolean {
  let difference = expected.length ^ presented.length;
  const length = Math.max(expected.length, presented.length);
  for (let i = 0; i < length; i += 1) {
    difference |= (expected.charCodeAt(i) || 0) ^ (presented.charCodeAt(i) || 0);
  }
  return difference === 0;
}

export const router = t.router;
export const publicProcedure = t.procedure;
export const operatorProcedure = t.procedure.use(({ ctx, next }) => {
  const { operatorToken, requestToken } = ctx;
  if (!operatorToken || !requestToken || !sameToken(operatorToken, requestToken)) {
    throw new TRPCError({ code: 'UNAUTHORIZED', message: 'Operator token required' });
  }
  return next();
});
export const createCallerFactory = t.createCallerFactory;
