import { initTRPC, TRPCError } from '@trpc/server';
import type { Context } from './context';
import type { Role } from './roles';

const t = initTRPC.context<Context>().create();

export const router = t.router;
export const publicProcedure = t.procedure;
export function roleProcedure(...allowed: Role[]) {
  return t.procedure.use(({ ctx, next }) => {
    if (!ctx.session) {
      throw new TRPCError({ code: 'UNAUTHORIZED', message: 'Sign-in required' });
    }
    if (!allowed.includes(ctx.session.role)) {
      throw new TRPCError({ code: 'FORBIDDEN', message: 'This role may not call this procedure' });
    }
    return next();
  });
}
export const createCallerFactory = t.createCallerFactory;
