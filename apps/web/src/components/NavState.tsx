'use client';

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

interface NavState {
  suppressCurrent: boolean;
  setSuppressCurrent: (value: boolean) => void;
}

const NavStateContext = createContext<NavState | null>(null);

export function NavStateProvider({ children }: { children: ReactNode }) {
  const [suppressCurrent, setSuppressCurrent] = useState(false);
  const value = useMemo(() => ({ suppressCurrent, setSuppressCurrent }), [suppressCurrent]);
  return <NavStateContext.Provider value={value}>{children}</NavStateContext.Provider>;
}

export function useSuppressCurrent(): boolean {
  return useContext(NavStateContext)?.suppressCurrent ?? false;
}

export function NotFoundMarker() {
  const state = useContext(NavStateContext);
  const setSuppressCurrent = state?.setSuppressCurrent;
  useEffect(() => {
    setSuppressCurrent?.(true);
    return () => setSuppressCurrent?.(false);
  }, [setSuppressCurrent]);
  return null;
}
