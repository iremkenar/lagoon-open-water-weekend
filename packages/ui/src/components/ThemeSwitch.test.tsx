import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { themeCookie, type ThemeChoice } from '../theme-preference';
import { ThemeSwitch } from './ThemeSwitch';

const labels: Record<ThemeChoice, string> = {
  system: 'System',
  light: 'Light',
  dark: 'Dark',
  'high-contrast': 'High contrast',
};

function renderSwitch(initial: ThemeChoice = 'system') {
  return render(<ThemeSwitch legend="Theme" labels={labels} initial={initial} />);
}

function storedCookie(): string | undefined {
  return document.cookie
    .split('; ')
    .find((entry) => entry.startsWith(`${themeCookie.name}=`))
    ?.split('=')[1];
}

afterEach(() => {
  document.cookie = `${themeCookie.name}=; Path=/; Max-Age=0`;
  delete document.documentElement.dataset.theme;
});

describe('ThemeSwitch structure', () => {
  it('is a native fieldset named by its legend, with one radio per choice', () => {
    renderSwitch();
    const group = screen.getByRole('group', { name: 'Theme' });
    expect(group.tagName).toBe('FIELDSET');
    expect(group.hasAttribute('role')).toBe(false);
    expect(screen.getAllByRole('radio').map((r) => (r as HTMLInputElement).value)).toEqual([
      'system',
      'light',
      'dark',
      'high-contrast',
    ]);
  });

  it('gives every radio an accessible name', () => {
    renderSwitch();
    for (const label of Object.values(labels)) {
      expect(screen.getByRole('radio', { name: label })).toBeDefined();
    }
  });

  it.each(['system', 'light', 'dark', 'high-contrast'] as const)(
    'shows %s as selected when that is the initial choice',
    (initial) => {
      renderSwitch(initial);
      const checked = screen.getAllByRole('radio').filter((r) => (r as HTMLInputElement).checked);
      expect(checked.map((r) => (r as HTMLInputElement).value)).toEqual([initial]);
    },
  );
});

describe('ThemeSwitch without user action', () => {
  it('writes no cookie and no theme attribute when it renders', () => {
    renderSwitch('dark');
    expect(document.cookie).toBe('');
    expect(document.documentElement.hasAttribute('data-theme')).toBe(false);
  });
});

describe('ThemeSwitch on user action', () => {
  it('applies the chosen theme and stores the preference when a radio is clicked', async () => {
    renderSwitch();
    await userEvent.setup().click(screen.getByRole('radio', { name: 'Dark' }));
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(storedCookie()).toBe('dark');
  });

  it('can be used with the keyboard alone', async () => {
    const user = userEvent.setup();
    renderSwitch('system');
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole('radio', { name: 'System' }));
    await user.keyboard('{ArrowRight}');
    expect(document.documentElement.dataset.theme).toBe('light');
    await user.keyboard('{ArrowRight}{ArrowRight}');
    expect(document.documentElement.dataset.theme).toBe('high-contrast');
    expect(storedCookie()).toBe('high-contrast');
    expect((screen.getByRole('radio', { name: 'High contrast' }) as HTMLInputElement).checked).toBe(
      true,
    );
  });

  it('goes back to the system setting by removing the attribute and the cookie', async () => {
    const user = userEvent.setup();
    renderSwitch('dark');
    await user.click(screen.getByRole('radio', { name: 'Light' }));
    expect(storedCookie()).toBe('light');
    await user.click(screen.getByRole('radio', { name: 'System' }));
    expect(document.documentElement.hasAttribute('data-theme')).toBe(false);
    expect(storedCookie()).toBeUndefined();
  });
});
