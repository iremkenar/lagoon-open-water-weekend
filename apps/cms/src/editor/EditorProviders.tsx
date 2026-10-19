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
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { navigateTo } from './navigate';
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
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
}

const EditorSessionContext = createContext<EditorSessionValue | null>(null);

export function useEditorSession(): EditorSessionValue {
  const value = useContext(EditorSessionContext);
  if (value === null) throw new Error('useEditorSession needs EditorProviders');
  return value;
}

const deniedCodes = ['unable_to_create_user', 'unable_to_create_session'];
const recoveryGapMs = 10_000;

function noticeFromAddress(): SignInNotice {
  const reason = new URLSearchParams(window.location.search).get('error');
  if (reason === null) return null;
  return deniedCodes.includes(reason) ? 'denied' : 'failed';
}

async function requestAccess(): Promise<EditorSession | null> {
  try {
    const response = await fetch('/auth/access', { method: 'POST' });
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
  const lastRecovery = useRef<number | null>(null);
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
    void requestAccess().then((found) => {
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
      if (refusal !== 'unauthorized') return;
      const recently =
        lastRecovery.current !== null && Date.now() - lastRecovery.current < recoveryGapMs;
      lastRecovery.current = Date.now();
      const end = () => {
        queryClient.clear();
        setSession(null);
        setStatus('signed-out');
        setNotice('ended');
      };
      if (recently) {
        end();
        return;
      }
      void requestAccess().then((found) => {
        if (found === null) end();
        else void queryClient.invalidateQueries();
      });
    },
    [queryClient],
  );

  const signIn = useCallback(async () => {
    try {
      const response = await fetch('/auth/sign-in/social', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          provider: 'provider',
          callbackURL: '/editor',
          errorCallbackURL: '/editor',
        }),
      });
      const { url } = (await response.json()) as { url?: unknown };
      if (!response.ok || typeof url !== 'string' || !/^https?:\/\//.test(url)) {
        throw new Error('No sign-in address');
      }
      navigateTo(url);
    } catch {
      setNotice('failed');
    }
  }, []);

  const signOut = useCallback(async () => {
    await fetch('/auth/logout', { method: 'POST' }).catch(() => null);
    queryClient.clear();
    setSession(null);
    setStatus('signed-out');
    setNotice(null);
    setForbidden(false);
  }, [queryClient]);

  const value = useMemo<EditorSessionValue>(
    () => ({ status, session, notice, forbidden, reportFailure, signIn, signOut }),
    [status, session, notice, forbidden, reportFailure, signIn, signOut],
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
