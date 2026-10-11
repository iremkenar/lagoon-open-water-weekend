import type { ReactNode } from 'react';

export interface FactItem {
  id: string;
  label: string;
  value: ReactNode;
}

export interface FactListProps {
  items: readonly FactItem[];
}

export function FactList({ items }: FactListProps) {
  if (items.length === 0) return null;
  return (
    <dl className="grid gap-4 sm:grid-cols-2">
      {items.map((item) => (
        <div key={item.id} className="border-border-strong border-b pb-2">
          <dt className="text-fg-muted font-bold">{item.label}</dt>
          <dd className="mt-1 text-lg">{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}
