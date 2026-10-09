import 'server-only';
import type { AppRouter } from '@lagoon/router';
import { createTRPCClient, httpBatchLink } from '@trpc/client';

// This client is only ever used from Server Components, so the browser never calls
// apps/api directly and the API needs no CORS configuration.
const apiUrl = process.env.API_URL ?? 'http://localhost:4000';

export const trpc = createTRPCClient<AppRouter>({
  links: [httpBatchLink({ url: apiUrl })],
});
