import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { themeCookie } from '../theme-preference';
import type { ThemeName } from '../tokens/tokens';
import { ThemeSwitch } from './ThemeSwitch';

const labels: Record<ThemeName, string> = {
  light: 'Light',
  dark: 'Dark',
  'high-contrast': 'High contrast',
};

function renderSwitch(initial: ThemeName | null = null) {
  return render(<ThemeSwitch legend="Theme" labels={labels} initial={initial} />);
}

function storedCookie(): string | undefined {
  return document.cookie
    .split('; ')
    .find((entry) => entry.startsWith(`${themeCookie.name}=`))
    ?.split('=')[1];
}

const pressed = () =>
  screen
    .getAllByRole('button')
    .filter((button) => button.getAttribute('aria-pressed') === 'true')
    .map((button) => button.getAttribute('aria-label'));

afterEach(() => {
  document.cookie = `${themeCookie.name}=; Path=/; Max-Age=0`;
  delete document.documentElement.dataset.theme;
});

describe('ThemeSwitch structure', () => {
  it('is a native fieldset named by a visually hidden legend', () => {
    renderSwitch();
    const group = screen.getByRole('group', { name: 'Theme' });
    expect(group.tagName).toBe('FIELDSET');
    const legend = group.querySelector('legend');
    expect(legend?.textContent).toBe('Theme');
    expect(legend?.className).toContain('sr-only');
  });

  it('shows no visible "Theme" text and no System option', () => {
    renderSwitch();
    expect(screen.queryByRole('button', { name: /system/i })).toBeNull();
    expect(screen.queryByRole('radio')).toBeNull();
    const visible = [...document.body.querySelectorAll('*')].filter(
      (el) =>
        el.children.length === 0 && el.textContent === 'Theme' && !el.className.includes('sr-only'),
    );
    expect(visible).toEqual([]);
  });

  it('has three icon-only toggle buttons in the order light, dark, high contrast', () => {
    renderSwitch();
    const buttons = screen.getAllByRole('button');
    expect(buttons.map((b) => b.getAttribute('aria-label'))).toEqual([
      'Light',
      'Dark',
      'High contrast',
    ]);
    for (const button of buttons) {
      expect(button.getAttribute('type')).toBe('button');
      expect(button.textContent).toBe('');
    }
  });

  it('names each button in the language it was given', () => {
    render(
      <ThemeSwitch
        legend="Tema"
        labels={{ light: 'Açık', dark: 'Koyu', 'high-contrast': 'Yüksek karşıtlık' }}
        initial={null}
      />,
    );
    expect(screen.getByRole('group', { name: 'Tema' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Koyu' })).toBeTruthy();
  });

  it('draws a different inline icon on each button, hidden from screen readers', () => {
    renderSwitch();
    const shapes = screen.getAllByRole('button').map((button) => {
      const svg = button.querySelector('svg');
      expect(svg?.getAttribute('aria-hidden')).toBe('true');
      expect(svg?.getAttribute('focusable')).toBe('false');
      return svg?.innerHTML;
    });
    expect(new Set(shapes).size).toBe(3);
  });

  it('draws a sun, a moon and a contrast circle', () => {
    renderSwitch();
    const [light, dark, contrast] = screen
      .getAllByRole('button')
      .map((b) => b.querySelector('svg')?.innerHTML ?? '');
    expect(light).toContain('<circle cx="12" cy="12" r="4"');
    expect(dark).toContain('M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z');
    expect(contrast).toContain('<circle cx="12" cy="12" r="10"');
    expect(contrast).toContain('M12 18a6 6 0 0 0 0-12v12z');
  });

  it('draws each button 32 px square with a 1 px border and an 18 px icon', () => {
    renderSwitch();
    for (const button of screen.getAllByRole('button')) {
      const classes = button.className.split(/\s+/);
      expect(classes).toEqual(expect.arrayContaining(['h-8', 'w-8', 'border']));
      expect(classes).not.toContain('border-2');
      const svg = button.querySelector('svg');
      expect(svg?.getAttribute('width')).toBe('18');
      expect(svg?.getAttribute('height')).toBe('18');
    }
  });

  it('keeps a 44 px hit area by extending the button 7 px from its padding box (6 px beyond the 1 px border) on every side, without changing how it looks', () => {
    renderSwitch();
    for (const button of screen.getAllByRole('button')) {
      expect(button.className.split(/\s+/)).toEqual(
        expect.arrayContaining([
          'relative',
          'before:absolute',
          'before:-inset-[7px]',
          "before:content-['']",
        ]),
      );
    }
  });

  it('spaces the buttons 12 px apart, so 32 px plus 12 px makes a pitch of 44 px and the hit areas touch without overlapping', () => {
    renderSwitch();
    const row = screen.getAllByRole('button')[0]?.parentElement;
    expect(row?.className.split(/\s+/)).toEqual(expect.arrayContaining(['flex', 'gap-3']));
  });

  it('shows a visible focus ring of 2 px with a 2 px gap', () => {
    renderSwitch();
    for (const button of screen.getAllByRole('button')) {
      expect(button.className.split(/\s+/)).toEqual(
        expect.arrayContaining([
          'focus-visible:outline-2',
          'focus-visible:outline-offset-2',
          'focus-visible:outline-focus-ring',
        ]),
      );
    }
  });

  it('draws the unpressed state on the surface and the pressed state as a yellow fill behind dark ink', () => {
    renderSwitch('dark');
    const [light, dark] = screen.getAllByRole('button');
    expect(light?.className.split(/\s+/)).toEqual(
      expect.arrayContaining(['bg-surface', 'text-fg', 'border-border-strong']),
    );
    expect(dark?.className.split(/\s+/)).toEqual(
      expect.arrayContaining(['bg-accent', 'text-on-accent', 'border-button-border']),
    );
  });
});

describe('ThemeSwitch state', () => {
  it('presses nothing when there is no stored choice, so the device setting applies', () => {
    renderSwitch(null);
    expect(pressed()).toEqual([]);
  });

  it.each(['light', 'dark', 'high-contrast'] as const)(
    'presses only %s when it is stored',
    (initial) => {
      renderSwitch(initial);
      expect(pressed()).toEqual([labels[initial]]);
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
  it('applies the theme, stores the choice and presses the button when it is clicked', async () => {
    renderSwitch();
    await userEvent.setup().click(screen.getByRole('button', { name: 'Dark' }));
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(storedCookie()).toBe('dark');
    expect(pressed()).toEqual(['Dark']);
  });

  it('moves the choice from one theme to another', async () => {
    const user = userEvent.setup();
    renderSwitch('dark');
    await user.click(screen.getByRole('button', { name: 'High contrast' }));
    expect(document.documentElement.dataset.theme).toBe('high-contrast');
    expect(storedCookie()).toBe('high-contrast');
    expect(pressed()).toEqual(['High contrast']);
  });

  it('clears the choice when the pressed button is pressed again: attribute and cookie are removed', async () => {
    const user = userEvent.setup();
    renderSwitch();
    await user.click(screen.getByRole('button', { name: 'Light' }));
    expect(storedCookie()).toBe('light');
    await user.click(screen.getByRole('button', { name: 'Light' }));
    expect(document.documentElement.hasAttribute('data-theme')).toBe(false);
    expect(storedCookie()).toBeUndefined();
    expect(pressed()).toEqual([]);
  });

  it('can clear a choice that came from the server, not from this page visit', async () => {
    renderSwitch('dark');
    document.cookie = `${themeCookie.name}=dark; Path=/`;
    await userEvent.setup().click(screen.getByRole('button', { name: 'Dark' }));
    expect(storedCookie()).toBeUndefined();
    expect(pressed()).toEqual([]);
  });

  it('works with the keyboard alone: one tab stop per button, Enter and Space toggle', async () => {
    const user = userEvent.setup();
    renderSwitch();
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Light' }));
    await user.keyboard('{Enter}');
    expect(document.documentElement.dataset.theme).toBe('light');
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Dark' }));
    await user.keyboard(' ');
    expect(document.documentElement.dataset.theme).toBe('dark');
    await user.tab();
    await user.keyboard('{Enter}');
    expect(document.documentElement.dataset.theme).toBe('high-contrast');
    expect(storedCookie()).toBe('high-contrast');
    await user.keyboard('{Enter}');
    expect(document.documentElement.hasAttribute('data-theme')).toBe(false);
    expect(storedCookie()).toBeUndefined();
  });
});
