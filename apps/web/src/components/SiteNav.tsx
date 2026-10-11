'use client';

import { usePathname } from 'next/navigation';
import { useSuppressCurrent } from './NavState';

export interface SiteNavProps {
  label: string;
  links: readonly { href: string; label: string }[];
}

function isCurrent(pathname: string, href: string, isHome: boolean): boolean {
  return isHome ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
}

export function SiteNav({ label, links }: SiteNavProps) {
  const pathname = usePathname();
  const suppressCurrent = useSuppressCurrent();
  return (
    <nav aria-label={label}>
      <ul className="flex flex-wrap gap-x-2">
        {links.map((link, index) => (
          <li key={link.href}>
            <a
              href={link.href}
              aria-current={
                !suppressCurrent && isCurrent(pathname, link.href, index === 0) ? 'page' : undefined
              }
              className="inline-flex min-h-(--lg-space-touch) items-center px-3 font-bold underline-offset-4 hover:underline aria-[current=page]:underline"
            >
              {link.label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
