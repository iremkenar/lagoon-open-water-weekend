export interface BreadcrumbItem {
  label: string;
  href?: string;
}

export interface BreadcrumbsProps {
  label: string;
  items: readonly BreadcrumbItem[];
}

export function Breadcrumbs({ label, items }: BreadcrumbsProps) {
  const lastIndex = items.length - 1;
  return (
    <nav aria-label={label}>
      <ol className="flex flex-wrap items-center gap-2">
        {items.map((item, index) => (
          <li key={item.label} className="flex items-center gap-2">
            {index === lastIndex || item.href === undefined ? (
              <span aria-current={index === lastIndex ? 'page' : undefined} className="font-bold">
                {item.label}
              </span>
            ) : (
              <a
                href={item.href}
                className="inline-flex min-h-(--lg-space-touch) items-center underline"
              >
                {item.label}
              </a>
            )}
            {index < lastIndex ? <span aria-hidden="true">/</span> : null}
          </li>
        ))}
      </ol>
    </nav>
  );
}
