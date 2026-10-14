// @vitest-environment jsdom
import { act, render, screen } from '@testing-library/react';
import { createTranslator } from 'use-intl/core';
import { afterEach, describe, expect, it, vi } from 'vitest';
import en from '../../messages/en.json';

vi.mock('next-intl', () => ({
  useTranslations: () => createTranslator({ locale: 'en', messages: en }),
}));

import { OfflineBanner } from './OfflineBanner';

function setOnline(value: boolean) {
  vi.spyOn(window.navigator, 'onLine', 'get').mockReturnValue(value);
  act(() => {
    window.dispatchEvent(new Event(value ? 'online' : 'offline'));
  });
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('OfflineBanner', () => {
  it('appears when the connection is lost, says the pages are saved copies, and goes when it returns', () => {
    vi.spyOn(window.navigator, 'onLine', 'get').mockReturnValue(true);
    render(<OfflineBanner />);
    expect(screen.getByRole('status').textContent).toBe('');

    setOnline(false);
    expect(screen.getByRole('status').textContent).toContain('saved copies');

    setOnline(true);
    expect(screen.getByRole('status').textContent).toBe('');
  });
});
