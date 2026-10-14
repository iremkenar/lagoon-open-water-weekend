'use client';

import { EditorProviders, useOperatorToken } from './EditorProviders';
import { TokenForm } from './TokenForm';
import { Workspace } from './Workspace';

function EditorGate() {
  const { token } = useOperatorToken();
  return token === null ? <TokenForm /> : <Workspace />;
}

export function EditorApp() {
  return (
    <EditorProviders>
      <EditorGate />
    </EditorProviders>
  );
}
