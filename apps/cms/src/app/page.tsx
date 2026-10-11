import { copy } from '../copy';

export default function CmsHomePage() {
  return (
    <>
      <div className="bg-surface-inverse text-fg-inverse">
        <div className="mx-auto max-w-5xl px-4 py-12 sm:py-16">
          <p className="text-accent-on-dark text-lg font-bold tracking-widest uppercase">
            {copy.home.eyebrow}
          </p>
          <h1 className="text-display mt-2 font-bold uppercase">{copy.siteName}</h1>
        </div>
        <div aria-hidden="true" className="bg-accent h-2" />
      </div>
      <div className="mx-auto max-w-5xl space-y-4 px-4 py-10">
        <p>{copy.home.intro}</p>
        <p className="bg-surface-subtle border-border-strong text-fg-muted rounded-(--lg-radius) border p-4">
          {copy.home.demoNotice}
        </p>
      </div>
    </>
  );
}
