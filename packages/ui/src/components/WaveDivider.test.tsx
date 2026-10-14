import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { WaveDivider } from './WaveDivider';

describe('WaveDivider', () => {
  it('is decorative: hidden from screen readers and not focusable', () => {
    const { container } = render(<WaveDivider tone="surface" />);
    const svg = container.querySelector('svg');
    expect(svg?.getAttribute('aria-hidden')).toBe('true');
    expect(svg?.getAttribute('focusable')).toBe('false');
    expect(svg?.querySelector('title')).toBeNull();
  });

  it('stretches to the full width without distorting its height', () => {
    const { container } = render(<WaveDivider tone="surface" />);
    const svg = container.querySelector('svg');
    expect(svg?.getAttribute('preserveAspectRatio')).toBe('none');
    expect(svg?.getAttribute('class')).toContain('w-full');
  });

  it('can be flipped to close a dark section', () => {
    const plain = render(<WaveDivider tone="surface" />).container.innerHTML;
    const flipped = render(<WaveDivider tone="surface" flip />).container.innerHTML;
    expect(flipped).not.toBe(plain);
    expect(flipped).toContain('rotate-180');
  });
});
