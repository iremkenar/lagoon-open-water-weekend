import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Hero } from './Hero';

describe('Hero', () => {
  it('has the page title as the one level-one heading', () => {
    render(<Hero title="Courses" />);
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.getByRole('heading', { level: 1, name: 'Courses' })).toBeTruthy();
  });

  it('shows an optional eyebrow before the title and a lead text after it', () => {
    render(<Hero eyebrow="Ölüdeniz" title="Courses" lead="Pick a distance" />);
    const text = document.body.textContent ?? '';
    expect(text.indexOf('Ölüdeniz')).toBeLessThan(text.indexOf('Courses'));
    expect(text.indexOf('Courses')).toBeLessThan(text.indexOf('Pick a distance'));
  });

  it('leaves out the eyebrow and lead when they are not given', () => {
    const { container } = render(<Hero title="Courses" />);
    expect(container.querySelectorAll('p')).toHaveLength(0);
  });

  it('puts yellow text on the dark surface only', () => {
    const { container } = render(<Hero eyebrow="E" title="T" />);
    const dark = container.firstElementChild;
    expect(dark?.className).toContain('bg-surface-inverse');
    expect(dark?.querySelector('.text-accent-on-dark')).not.toBeNull();
  });

  it('closes with a decorative accent bar that screen readers skip', () => {
    const { container } = render(<Hero title="T" />);
    expect(container.querySelector('[aria-hidden="true"].bg-accent')).not.toBeNull();
  });

  it('can be compact for inner pages', () => {
    const large = render(<Hero title="T" />).container.innerHTML;
    const compact = render(<Hero title="T" compact />).container.innerHTML;
    expect(compact).not.toBe(large);
  });

  it('renders extra content such as actions below the lead', () => {
    render(
      <Hero title="T">
        <a href="/x">Go</a>
      </Hero>,
    );
    expect(screen.getByRole('link', { name: 'Go' })).toBeTruthy();
  });

  it('has no background slot unless one is given', () => {
    const { container } = render(<Hero title="T" />);
    expect(container.querySelector('[data-slot="background"]')).toBeNull();
  });

  it('can hold a decorative background behind the text that screen readers skip', () => {
    const { container } = render(<Hero title="T" background={<span data-testid="bg" />} />);
    const slot = container.querySelector('[data-slot="background"]');
    expect(slot?.getAttribute('aria-hidden')).toBe('true');
    expect(slot?.className).toContain('absolute');
    expect(slot?.querySelector('[data-testid="bg"]')).not.toBeNull();
    expect(screen.getByRole('heading', { level: 1 }).closest('.relative')).not.toBeNull();
  });

  it('puts a scrim over the background that follows the scrim token', () => {
    const { container } = render(<Hero title="T" background={<span />} />);
    const slot = container.querySelector('[data-slot="background"]') as HTMLElement;
    const scrim = slot.querySelector('[data-scrim]') as HTMLElement;
    expect(scrim.className).toContain('bg-surface-inverse');
    expect(scrim.className).toContain('absolute');
    expect(scrim.getAttribute('style')).toContain('var(--lg-scrim-opacity)');
    expect(slot.lastElementChild).toBe(scrim);
  });

  it('has no scrim without a background', () => {
    const { container } = render(<Hero title="T" />);
    expect(container.querySelector('[data-scrim]')).toBeNull();
  });
});
