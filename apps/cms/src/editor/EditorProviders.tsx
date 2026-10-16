'use client';

import type { AppRouter } from '@lagoon/shared';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createTRPCClient, httpBatchLink } from '@trpc/client';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { refusalOf } from './refusal';
import { TRPCProvider } from './trpc-react';

export interface EditorSession {
  login: string;
  role: string;
}

export type SignInNotice = 'denied' | 'failed' | 'ended' | null;

interface EditorSessionValue {
  status: 'loading' | 'signed-out' | 'signed-in';
  session: EditorSession | null;
  notice: SignInNotice;
  forbidden: boolean;
  reportFailure: (error: unknown) => void;
  signOut: () => Promise<void>;
}

const EditorSessionContext = createContext<EditorSessionValue | null>(null);

export function useEditorSession(): EditorSessionValue {
  const value = useContext(EditorSessionContext);
  if (value === null) throw new Error('useEditorSession needs EditorProviders');
  return value;
}

function noticeFromAddress(): SignInNotice {
  const reason = new URLSearchParams(window.location.search).get('signin');
  return reason === 'denied' || reason === 'failed' ? reason : null;
}

async function fetchSession(): Promise<EditorSession | null> {
  try {
    const response = await fetch('/auth/session');
    return response.ok ? ((await response.json()) as EditorSession) : null;
  } catch {
    return null;
  }
}

export function EditorProviders({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<EditorSession | null>(null);
  const [status, setStatus] = useState<EditorSessionValue['status']>('loading');
  const [notice, setNotice] = useState<SignInNotice>(null);
  const [forbidden, setForbidden] = useState(false);
  const [queryClient] = useState(
    () => new QueryClient({ defaultOptions: { queries: { retry: false } } }),
  );
  const [trpcClient] = useState(() =>
    createTRPCClient<AppRouter>({
      links: [httpBatchLink({ url: '/trpc' })],
    }),
  );

  useEffect(() => {
    let current = true;
    setNotice(noticeFromAddress());
    void fetchSession().then((found) => {
      if (!current) return;
      setSession(found);
      setStatus(found === null ? 'signed-out' : 'signed-in');
    });
    return () => {
      current = false;
    };
  }, []);

  const reportFailure = useCallback(
    (error: unknown) => {
      const refusal = refusalOf(error);
      if (refusal === 'forbidden') setForbidden(true);
      if (refusal === 'unauthorized') {
        queryClient.clear();
        setSession(null);
        setStatus('signed-out');
        setNotice('ended');
      }
    },
    [queryClient],
  );

  const signOut = useCallback(async () => {
    await fetch('/auth/logout', { method: 'POST' }).catch(() => null);
    queryClient.clear();
    setSession(null);
    setStatus('signed-out');
    setNotice(null);
    setForbidden(false);
  }, [queryClient]);

  const value = useMemo<EditorSessionValue>(
    () => ({ status, session, notice, forbidden, reportFailure, signOut }),
    [status, session, notice, forbidden, reportFailure, signOut],
  );

  return (
    <EditorSessionContext.Provider value={value}>
      <QueryClientProvider client={queryClient}>
        <TRPCProvider trpcClient={trpcClient} queryClient={queryClient}>
          {children}
        </TRPCProvider>
      </QueryClientProvider>
    </EditorSessionContext.Provider>
  );
}
