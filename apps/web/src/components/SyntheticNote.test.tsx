// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { documentOf, markupOf } from '../render.test-helper';

vi.mock('server-only', () => ({}));
vi.mock(
  'next-intl/server',
  async () => (await import('../intl-server.test-helper')).intlServerMock,
);

import { SyntheticNote } from './SyntheticNote';

describe('SyntheticNote', () => {
  it('says in plain words that all people are synthetic', async () => {
    const page = documentOf(await markupOf(SyntheticNote({ locale: 'en' })));
    expect(page.body.textContent).toBe(
      'All people on this site are synthetic. No real swimmer, name or result is shown.',
    );
  });

  it('says it in Turkish', async () => {
    const page = documentOf(await markupOf(SyntheticNote({ locale: 'tr' })));
    expect(page.body.textContent).toContain('kurgusaldır');
  });

  it('is visible text, not hidden', async () => {
    const page = documentOf(await markupOf(SyntheticNote({ locale: 'en' })));
    expect(page.querySelector('[hidden], .sr-only, [aria-hidden]')).toBeNull();
  });
});
