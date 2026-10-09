import 'server-only';
import type { AppRouter } from '@lagoon/router';
import { createTRPCClient, httpBatchLink } from '@trpc/client';

const apiUrl = process.env.API_URL ?? 'http://localhost:4000';

export const trpc = createTRPCClient<AppRouter>({
  links: [httpBatchLink({ url: apiUrl })],
});
