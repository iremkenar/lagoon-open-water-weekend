import { copy } from '../../copy';
import { EditorApp } from '../../editor/EditorApp';

export const metadata = { title: `${copy.editor.pageTitle} | ${copy.siteName}` };

export default function EditorPage() {
  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-10">
      <h1 className="text-display font-bold uppercase">{copy.editor.pageTitle}</h1>
      <p>{copy.editor.intro}</p>
      <EditorApp />
    </div>
  );
}
