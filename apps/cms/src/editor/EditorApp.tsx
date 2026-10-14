'use client';

import { Button } from '@lagoon/ui';
import { copy } from '../copy';
import { EditorProviders, useEditorSession } from './EditorProviders';
import { SignIn } from './SignIn';
import { Workspace } from './Workspace';

function EditorGate() {
  const { status, session, signOut } = useEditorSession();
  if (status === 'loading') return <p>{copy.editor.loading}</p>;
  if (status === 'signed-out' || session === null) return <SignIn />;
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-4">
        <p>{copy.editor.signedInAs(session.login)}</p>
        <Button variant="secondary" onClick={() => void signOut()}>
          {copy.editor.signOut}
        </Button>
      </div>
      <Workspace />
    </div>
  );
}

export function EditorApp() {
  return (
    <EditorProviders>
      <EditorGate />
    </EditorProviders>
  );
}
