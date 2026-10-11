import { useId, type ReactNode } from 'react';

export type HeadingLevel = 2 | 3 | 4;

export interface CardProps {
  heading: ReactNode;
  headingLevel?: HeadingLevel;
  href?: string;
  as?: 'article' | 'li';
  badges?: ReactNode;
  footer?: ReactNode;
  className?: string;
  children?: ReactNode;
}

const cardClasses =
  'relative flex flex-col gap-3 rounded-(--lg-radius) border-2 border-border-strong bg-surface p-4 text-fg has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-focus-ring';

export function Card({
  heading,
  headingLevel = 2,
  href,
  as = 'article',
  badges,
  footer,
  className,
  children,
}: CardProps) {
  const Tag = as;
  const headingId = useId();
  const Heading = `h${headingLevel}` as const;
  const classes = [cardClasses, className].filter(Boolean).join(' ');
  return (
    <Tag className={classes} aria-labelledby={headingId}>
      {badges ? <div className="relative z-10 flex flex-wrap gap-2">{badges}</div> : null}
      <Heading id={headingId} className="text-xl">
        {href ? (
          <a href={href} className="underline after:absolute after:inset-0 after:content-['']">
            {heading}
          </a>
        ) : (
          heading
        )}
      </Heading>
      {children}
      {footer ? <div className="relative z-10 mt-auto">{footer}</div> : null}
    </Tag>
  );
}
