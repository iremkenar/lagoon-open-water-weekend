'use client';

import { copy } from '../copy';
import { useEditorSession } from './EditorProviders';

const buttonClasses =
  'inline-flex min-h-(--lg-space-touch) min-w-(--lg-space-touch) items-center justify-center rounded-(--lg-radius) border-2 px-5 py-2 font-bold bg-accent text-on-accent border-button-border';

export function SignIn() {
  const { notice, signIn } = useEditorSession();
  const message = notice === null ? null : copy.editor.signIn[notice];

  return (
    <div className="max-w-md space-y-4">
      <p>{copy.editor.signIn.hint}</p>
      {message === null ? null : <p role="alert">{message}</p>}
      <button type="button" onClick={() => void signIn()} className={buttonClasses}>
        {copy.editor.signIn.button}
      </button>
    </div>
  );
}
