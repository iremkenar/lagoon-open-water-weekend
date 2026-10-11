import { useId } from 'react';
import type { HeadingLevel } from './Card';

export interface KeyDateItem {
  id: string;
  label: string;
  display: string;
  dateTime?: string;
}

export interface KeyDatesProps {
  heading: string;
  headingLevel?: HeadingLevel;
  items: readonly KeyDateItem[];
}

export function KeyDates({ heading, headingLevel = 2, items }: KeyDatesProps) {
  const headingId = useId();
  const Heading = `h${headingLevel}` as const;
  if (items.length === 0) return null;
  return (
    <section aria-labelledby={headingId} className="bg-surface-inverse text-fg-inverse">
      <div className="mx-auto max-w-5xl px-4 py-8">
        <Heading id={headingId} className="text-xl uppercase">
          {heading}
        </Heading>
        <dl className="mt-4 grid gap-6 sm:grid-cols-3">
          {items.map((item) => (
            <div key={item.id}>
              <dt className="text-accent-on-dark font-bold uppercase">{item.label}</dt>
              <dd className="mt-1 text-lg">
                {item.dateTime ? (
                  <time dateTime={item.dateTime}>{item.display}</time>
                ) : (
                  item.display
                )}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
