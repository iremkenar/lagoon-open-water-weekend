// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createTranslator } from 'use-intl/core';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import en from '../../messages/en.json';
import tr from '../../messages/tr.json';

const state = { locale: 'en' as 'en' | 'tr' };
const refresh = vi.fn();

vi.mock('next-intl', () => ({
  useLocale: () => state.locale,
  useTranslations: () =>
    createTranslator({ locale: state.locale, messages: state.locale === 'en' ? en : tr }),
}));
vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh }) }));

import { IndexingProvider } from './IndexingState';
import { RouteError } from './RouteError';

beforeEach(() => {
  state.locale = 'en';
  refresh.mockReset();
});

describe('RouteError', () => {
  it('shows the message in English and a retry button', () => {
    render(<RouteError error={new Error('boom')} reset={() => undefined} />);
    expect(screen.getByRole('heading', { level: 1, name: 'Something went wrong' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Try again' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Back to the home page' }).getAttribute('href')).toBe(
      '/en',
    );
  });

  it('shows the message in Turkish with a link to the Turkish home page', () => {
    state.locale = 'tr';
    render(<RouteError error={new Error('boom')} reset={() => undefined} />);
    expect(screen.getByRole('heading', { level: 1, name: 'Bir sorun oluştu' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Yeniden dene' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Ana sayfaya dön' }).getAttribute('href')).toBe('/tr');
    expect(document.querySelector('[lang="tr"]')).not.toBeNull();
  });

  it('never shows the error message or stack to the visitor', () => {
    render(<RouteError error={new Error('secret database detail')} reset={() => undefined} />);
    expect(document.body.textContent).not.toContain('secret database detail');
  });

  it('shows the digest as a reference when there is one', () => {
    const error = Object.assign(new Error('boom'), { digest: 'abc123' });
    render(<RouteError error={error} reset={() => undefined} />);
    expect(screen.getByText('Reference: abc123')).toBeTruthy();
  });

  it('shows no reference without a digest', () => {
    render(<RouteError error={new Error('boom')} reset={() => undefined} />);
    expect(screen.queryByText(/Reference/)).toBeNull();
  });

  it('puts focus on the error heading when it appears', () => {
    render(<RouteError error={new Error('boom')} reset={() => undefined} />);
    expect(document.activeElement).toBe(screen.getByRole('heading', { level: 1 }));
  });

  it('hands focus to the main content after a retry, once the error goes away', async () => {
    document.body.insertAdjacentHTML('afterbegin', '<main id="main-content" tabindex="-1"></main>');
    const { unmount } = render(<RouteError error={new Error('boom')} reset={() => undefined} />);
    await userEvent.setup().click(screen.getByRole('button', { name: 'Try again' }));
    unmount();
    expect(document.activeElement).toBe(document.getElementById('main-content'));
    document.getElementById('main-content')?.remove();
  });

  it('leaves focus alone when the error goes away because the visitor followed a link', () => {
    document.body.insertAdjacentHTML(
      'afterbegin',
      '<main id="main-content" tabindex="-1"></main><a id="nav-link" href="/en">Home</a>',
    );
    const { unmount } = render(<RouteError error={new Error('boom')} reset={() => undefined} />);
    document.getElementById('nav-link')?.focus();
    unmount();
    expect(document.activeElement).toBe(document.getElementById('nav-link'));
    document.getElementById('main-content')?.remove();
    document.getElementById('nav-link')?.remove();
  });

  it('does not fail when there is no main content to focus', () => {
    const { unmount } = render(<RouteError error={new Error('boom')} reset={() => undefined} />);
    expect(() => unmount()).not.toThrow();
  });

  it('retries by asking the server for the page again and resetting the boundary', async () => {
    const reset = vi.fn();
    render(<RouteError error={new Error('boom')} reset={reset} />);
    await userEvent.setup().click(screen.getByRole('button', { name: 'Try again' }));
    expect(refresh).toHaveBeenCalledTimes(1);
    expect(reset).toHaveBeenCalledTimes(1);
  });
});

describe('RouteError robots tag', () => {
  const robotsTags = () => [...document.head.querySelectorAll('meta[name="robots"]')];

  it('asks search engines not to index the error page when indexing is on', () => {
    render(
      <IndexingProvider indexing>
        <RouteError error={new Error('boom')} reset={() => undefined} />
      </IndexingProvider>,
    );
    expect(robotsTags().map((tag) => tag.getAttribute('content'))).toEqual(['noindex']);
  });

  it('adds no tag when indexing is off, because the page metadata already says noindex', () => {
    render(
      <IndexingProvider indexing={false}>
        <RouteError error={new Error('boom')} reset={() => undefined} />
      </IndexingProvider>,
    );
    expect(robotsTags()).toEqual([]);
  });

  it('adds no tag outside a provider', () => {
    render(<RouteError error={new Error('boom')} reset={() => undefined} />);
    expect(robotsTags()).toEqual([]);
  });
});
