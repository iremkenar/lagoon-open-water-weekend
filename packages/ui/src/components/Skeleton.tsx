export interface SkeletonProps {
  label: string;
  lines?: number;
  variant?: 'lines' | 'cards';
}

const lineClasses =
  'animate-pulse motion-reduce:animate-none rounded-(--lg-radius) bg-surface-subtle';

const variants = {
  lines: { container: 'space-y-3', line: `${lineClasses} h-5` },
  cards: { container: 'grid gap-4 sm:grid-cols-2', line: `${lineClasses} h-40` },
} as const;

export function Skeleton({ label, lines = 3, variant = 'lines' }: SkeletonProps) {
  const { container, line } = variants[variant];
  return (
    <div role="status" aria-busy="true" className={container}>
      <span className="sr-only">{label}</span>
      {Array.from({ length: lines }, (_, index) => (
        <div key={index} data-skeleton-line="" aria-hidden="true" className={line} />
      ))}
    </div>
  );
}
