import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { Card } from './Card';

describe('Card', () => {
  it('is an article named by its heading', () => {
    render(<Card heading="1.5 km swim">Body</Card>);
    expect(screen.getByRole('article', { name: '1.5 km swim' })).toBeTruthy();
    expect(screen.getByText('Body')).toBeTruthy();
  });

  it('uses the heading level it is given, h2 by default', () => {
    const { rerender } = render(<Card heading="A" />);
    expect(screen.getByRole('heading', { level: 2, name: 'A' })).toBeTruthy();
    rerender(<Card heading="A" headingLevel={3} />);
    expect(screen.getByRole('heading', { level: 3, name: 'A' })).toBeTruthy();
  });

  it('can be a list item inside a list', () => {
    render(
      <ul>
        <Card as="li" heading="A" />
      </ul>,
    );
    expect(screen.getAllByRole('listitem')).toHaveLength(1);
  });

  it('puts one link in the heading and makes the whole card clickable through it', () => {
    render(
      <Card heading="3 km swim" href="/en/courses/3km">
        <p>Details</p>
      </Card>,
    );
    const links = screen.getAllByRole('link');
    expect(links).toHaveLength(1);
    expect(links[0]?.getAttribute('href')).toBe('/en/courses/3km');
    expect(links[0]?.textContent).toBe('3 km swim');
    expect(links[0]?.className).toContain('after:absolute');
    expect(screen.getByRole('article').className).toContain('relative');
  });

  it('draws no link without an href', () => {
    render(<Card heading="A" />);
    expect(screen.queryByRole('link')).toBeNull();
  });

  it('reaches its link with one Tab press and activates nothing else', async () => {
    render(
      <Card heading="A" href="/a">
        text
      </Card>,
    );
    await userEvent.setup().tab();
    expect(document.activeElement).toBe(screen.getByRole('link'));
  });

  it('shows badges above the heading area and a footer below the body', () => {
    render(
      <Card heading="A" badges={<span>badge</span>} footer={<span>footer</span>}>
        body
      </Card>,
    );
    const article = screen.getByRole('article');
    const text = article.textContent ?? '';
    expect(text.indexOf('badge')).toBeLessThan(text.indexOf('body'));
    expect(text.indexOf('body')).toBeLessThan(text.indexOf('footer'));
  });

  it('keeps a visible border and surface from the tokens', () => {
    render(<Card heading="A" />);
    expect(screen.getByRole('article').className.split(/\s+/)).toEqual(
      expect.arrayContaining(['bg-surface', 'text-fg', 'border-2', 'border-border-strong']),
    );
  });
});
