import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SiteFooter } from './SiteFooter';

const links = [
  { href: '/en', label: 'Home' },
  { href: '/en/results', label: 'Results' },
];

describe('SiteFooter', () => {
  it('is a contentinfo landmark with a named navigation of links', () => {
    render(<SiteFooter label="Footer" links={links} notices={['Demo only']} />);
    const footer = screen.getByRole('contentinfo');
    const nav = within(footer).getByRole('navigation', { name: 'Footer' });
    expect(
      within(nav)
        .getAllByRole('link')
        .map((a) => a.getAttribute('href')),
    ).toEqual(['/en', '/en/results']);
  });

  it('shows every notice as text, in the order given', () => {
    render(<SiteFooter label="Footer" links={links} notices={['Demo only', 'All synthetic']} />);
    const footer = screen.getByRole('contentinfo');
    expect([...footer.querySelectorAll('p')].map((p) => p.textContent)).toEqual([
      'Demo only',
      'All synthetic',
    ]);
  });

  it('has no background by default', () => {
    const { container } = render(
      <SiteFooter label="Footer" links={links} notices={['Demo only']} />,
    );
    expect(container.querySelector('[data-slot="background"]')).toBeNull();
  });

  it('can hold a decorative background that screen readers skip', () => {
    const { container } = render(
      <SiteFooter
        label="Footer"
        links={links}
        notices={['Demo only']}
        background={<span data-testid="bg" />}
      />,
    );
    const slot = container.querySelector('[data-slot="background"]');
    expect(slot?.getAttribute('aria-hidden')).toBe('true');
    expect(slot?.querySelector('[data-testid="bg"]')).not.toBeNull();
  });

  it('keeps the links above the background', () => {
    const { container } = render(
      <SiteFooter label="Footer" links={links} notices={['N']} background={<span />} />,
    );
    const slot = container.querySelector('[data-slot="background"]') as HTMLElement;
    expect(slot.className).toContain('absolute');
    expect(slot.className).toContain('inset-0');
    expect(screen.getByRole('navigation').closest('.relative')).not.toBeNull();
  });

  it('puts a scrim over the background that follows the scrim token', () => {
    const { container } = render(
      <SiteFooter label="Footer" links={links} notices={['N']} background={<span />} />,
    );
    const scrim = container.querySelector('[data-slot="background"] [data-scrim]') as HTMLElement;
    expect(scrim.className).toContain('bg-surface-inverse');
    expect(scrim.getAttribute('style')).toContain('var(--lg-scrim-opacity)');
  });

  it('has no scrim without a background', () => {
    const { container } = render(<SiteFooter label="Footer" links={links} notices={['N']} />);
    expect(container.querySelector('[data-scrim]')).toBeNull();
  });

  it('shows a sources note after the notices', () => {
    render(
      <SiteFooter
        label="Footer"
        links={links}
        notices={['Demo only']}
        sourcesNote={<a href="/en/photo-credits">Photos come from these sources.</a>}
      />,
    );
    const footer = screen.getByRole('contentinfo');
    const paragraphs = [...footer.querySelectorAll('p')];
    expect(paragraphs.map((p) => p.textContent)).toEqual([
      'Demo only',
      'Photos come from these sources.',
    ]);
    expect(paragraphs[1]?.querySelector('a')?.getAttribute('href')).toBe('/en/photo-credits');
  });

  it('has no sources note unless one is given', () => {
    render(<SiteFooter label="Footer" links={links} notices={['Demo only']} />);
    expect(screen.getByRole('contentinfo').querySelectorAll('p')).toHaveLength(1);
  });
});
