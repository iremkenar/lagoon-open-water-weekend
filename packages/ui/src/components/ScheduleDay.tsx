import { useId } from 'react';
import type { HeadingLevel } from './Card';

export interface ScheduleItem {
  id: string;
  timeText: string;
  dateTime?: string;
  title: string;
  location: string;
  href?: string;
}

export interface ScheduleDayProps {
  heading: string;
  headingLevel?: HeadingLevel;
  emptyLabel?: string;
  items: readonly ScheduleItem[];
}

export function ScheduleDay({ heading, headingLevel = 2, emptyLabel, items }: ScheduleDayProps) {
  const headingId = useId();
  const Heading = `h${headingLevel}` as const;
  return (
    <section aria-labelledby={headingId} className="space-y-3">
      <Heading id={headingId} className="text-xl">
        {heading}
      </Heading>
      {items.length === 0 && emptyLabel ? (
        <p>{emptyLabel}</p>
      ) : (
        <ol className="border-border-strong divide-border-strong divide-y-2 rounded-(--lg-radius) border-2">
          {items.map((item) => (
            <li key={item.id} className="grid gap-1 p-4 sm:grid-cols-[14rem_1fr] sm:gap-4">
              <span className="text-fg-muted font-bold tabular-nums">
                {item.dateTime ? (
                  <time dateTime={item.dateTime}>{item.timeText}</time>
                ) : (
                  item.timeText
                )}
              </span>
              <span className="flex flex-col">
                <span className="text-lg font-bold">
                  {item.href ? (
                    <a
                      href={item.href}
                      className="inline-flex min-h-(--lg-space-touch) items-center underline"
                    >
                      {item.title}
                    </a>
                  ) : (
                    item.title
                  )}
                </span>
                <span>{item.location}</span>
              </span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
