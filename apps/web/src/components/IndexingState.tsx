'use client';

import { createContext, useContext, type ReactNode } from 'react';

const IndexingContext = createContext(false);

export function IndexingProvider({
  indexing,
  children,
}: {
  indexing: boolean;
  children: ReactNode;
}) {
  return <IndexingContext.Provider value={indexing}>{children}</IndexingContext.Provider>;
}

export function useIndexing(): boolean {
  return useContext(IndexingContext);
}
