'use client';

import type { AppRouter } from '@lagoon/router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createTRPCClient, httpBatchLink } from '@trpc/client';
import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import { TRPCProvider } from './trpc-react';

interface OperatorTokenValue {
  token: string | null;
  rejected: boolean;
  submit: (token: string) => void;
  reject: () => void;
}

const OperatorTokenContext = createContext<OperatorTokenValue | null>(null);

export function useOperatorToken(): OperatorTokenValue {
  const value = useContext(OperatorTokenContext);
  if (value === null) throw new Error('useOperatorToken needs EditorProviders');
  return value;
}

export function EditorProviders({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(null);
  const [rejected, setRejected] = useState(false);
  const [queryClient] = useState(
    () => new QueryClient({ defaultOptions: { queries: { retry: false } } }),
  );
  const trpcClient = useMemo(
    () =>
      createTRPCClient<AppRouter>({
        links: [
          httpBatchLink({
            url: '/trpc',
            headers: () => (token === null ? {} : { authorization: `Bearer ${token}` }),
          }),
        ],
      }),
    [token],
  );
  const value = useMemo<OperatorTokenValue>(
    () => ({
      token,
      rejected,
      submit: (next) => {
        setRejected(false);
        setToken(next);
      },
      reject: () => {
        setToken(null);
        setRejected(true);
      },
    }),
    [token, rejected],
  );

  return (
    <OperatorTokenContext.Provider value={value}>
      <QueryClientProvider client={queryClient}>
        <TRPCProvider trpcClient={trpcClient} queryClient={queryClient}>
          {children}
        </TRPCProvider>
      </QueryClientProvider>
    </OperatorTokenContext.Provider>
  );
}
