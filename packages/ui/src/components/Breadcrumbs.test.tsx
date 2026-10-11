import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { Breadcrumbs } from './Breadcrumbs';

const items = [
  { label: 'Home', href: '/en' },
  { label: 'Courses', href: '/en/courses' },
  { label: '3 km swim' },
];

describe('Breadcrumbs', () => {
  it('is a navigation landmark with the given name', () => {
    render(<Breadcrumbs label="Breadcrumb" items={items} />);
    expect(screen.getByRole('navigation', { name: 'Breadcrumb' })).toBeTruthy();
  });

  it('lists the trail in order', () => {
    render(<Breadcrumbs label="Breadcrumb" items={items} />);
    expect(screen.getAllByRole('listitem').map((i) => i.firstElementChild?.textContent)).toEqual([
      'Home',
      'Courses',
      '3 km swim',
    ]);
  });

  it('links every step except the current page', () => {
    render(<Breadcrumbs label="Breadcrumb" items={items} />);
    expect(screen.getAllByRole('link').map((l) => l.getAttribute('href'))).toEqual([
      '/en',
      '/en/courses',
    ]);
  });

  it('marks the last step as the current page', () => {
    render(<Breadcrumbs label="Breadcrumb" items={items} />);
    expect(screen.getByText('3 km swim').getAttribute('aria-current')).toBe('page');
  });

  it('hides the separators from screen readers', () => {
    const { container } = render(<Breadcrumbs label="Breadcrumb" items={items} />);
    const separators = container.querySelectorAll('[aria-hidden="true"]');
    expect(separators.length).toBe(2);
  });

  it('copes with two steps that have the same label', () => {
    render(
      <Breadcrumbs
        label="Breadcrumb"
        items={[{ label: 'Same', href: '/a' }, { label: 'Same', href: '/b' }, { label: 'End' }]}
      />,
    );
    expect(screen.getAllByRole('link')).toHaveLength(2);
  });

  it('tabs through the links only', async () => {
    render(<Breadcrumbs label="Breadcrumb" items={items} />);
    const user = userEvent.setup();
    await user.tab();
    expect(document.activeElement?.getAttribute('href')).toBe('/en');
    await user.tab();
    expect(document.activeElement?.getAttribute('href')).toBe('/en/courses');
    await user.tab();
    expect(document.activeElement).toBe(document.body);
  });
});
