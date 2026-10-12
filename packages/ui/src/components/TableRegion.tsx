import { useId, type ReactNode } from 'react';

export const headerClasses =
  'sticky top-0 bg-surface-subtle px-3 py-2 text-left font-bold border-b-2 border-border-strong';
export const cellClasses = 'px-3 py-2 border-b border-border-strong';

export interface TableRegionProps {
  caption: string;
  children: (captionId: string) => ReactNode;
}

export function TableRegion({ caption, children }: TableRegionProps) {
  const captionId = useId();
  return (
    <div
      role="region"
      aria-labelledby={captionId}
      tabIndex={0}
      className="border-border-strong relative max-h-[70vh] overflow-auto rounded-(--lg-radius) border"
    >
      <table className="w-full border-separate border-spacing-0 text-left [&>tbody>tr:last-child>*]:border-b-0">
        <caption id={captionId} className="px-3 py-2 text-left font-bold">
          {caption}
        </caption>
        {children(captionId)}
      </table>
    </div>
  );
}
