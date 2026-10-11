// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const state = { pathname: '/en' };
vi.mock('next/navigation', () => ({ usePathname: () => state.pathname }));

import { SiteNav } from './SiteNav';

const links = [
  { href: '/en', label: 'Home' },
  { href: '/en/courses', label: 'Courses' },
  { href: '/en/schedule', label: 'Schedule' },
];

beforeEach(() => {
  state.pathname = '/en';
});

describe('SiteNav', () => {
  it('is a navigation landmark with the given name and one link for each page', () => {
    render(<SiteNav label="Main" links={links} />);
    expect(screen.getByRole('navigation', { name: 'Main' })).toBeTruthy();
    expect(screen.getAllByRole('link').map((l) => l.getAttribute('href'))).toEqual([
      '/en',
      '/en/courses',
      '/en/schedule',
    ]);
  });

  it('marks the home page as current only on the home page', () => {
    render(<SiteNav label="Main" links={links} />);
    expect(screen.getByRole('link', { name: 'Home' }).getAttribute('aria-current')).toBe('page');
    expect(screen.getByRole('link', { name: 'Courses' }).hasAttribute('aria-current')).toBe(false);
  });

  it('marks the section as current on a page inside it', () => {
    state.pathname = '/en/courses/3km';
    render(<SiteNav label="Main" links={links} />);
    expect(screen.getByRole('link', { name: 'Courses' }).getAttribute('aria-current')).toBe('page');
    expect(screen.getByRole('link', { name: 'Home' }).hasAttribute('aria-current')).toBe(false);
  });

  it('keeps every link a large touch target', () => {
    render(<SiteNav label="Main" links={links} />);
    for (const link of screen.getAllByRole('link')) {
      expect(link.className).toContain('min-h-(--lg-space-touch)');
    }
  });
});
