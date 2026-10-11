'use client';

import { useState, type ReactNode } from 'react';
import { themeChoices, themeCookieString, type ThemeChoice } from '../theme-preference';

export interface ThemeSwitchProps {
  legend: string;
  labels: Record<ThemeChoice, string>;
  initial: ThemeChoice | null;
}

const icons: Record<ThemeChoice, ReactNode> = {
  light: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2" />
      <path d="M12 20v2" />
      <path d="m4.93 4.93 1.41 1.41" />
      <path d="m17.66 17.66 1.41 1.41" />
      <path d="M2 12h2" />
      <path d="M20 12h2" />
      <path d="m6.34 17.66-1.41 1.41" />
      <path d="m19.07 4.93-1.41 1.41" />
    </>
  ),
  dark: <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />,
  'high-contrast': (
    <>
      <circle cx="12" cy="12" r="10" />
      <path d="M12 18a6 6 0 0 0 0-12v12z" />
    </>
  ),
};

const base =
  "relative inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-(--lg-radius) border before:absolute before:-inset-[7px] before:content-[''] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring";
const unpressedClasses = 'bg-surface text-fg border-border-strong';
const pressedClasses = 'bg-accent text-on-accent border-button-border';

function applyChoice(choice: ThemeChoice | null): void {
  const root = document.documentElement;
  if (choice === null) delete root.dataset.theme;
  else root.dataset.theme = choice;
  document.cookie = themeCookieString(choice, { secure: window.location.protocol === 'https:' });
}

export function ThemeSwitch({ legend, labels, initial }: ThemeSwitchProps) {
  const [selected, setSelected] = useState<ThemeChoice | null>(initial);

  const choose = (choice: ThemeChoice) => {
    const next = selected === choice ? null : choice;
    setSelected(next);
    applyChoice(next);
  };

  return (
    <fieldset className="min-w-0">
      <legend className="sr-only">{legend}</legend>
      <div className="flex gap-3">
        {themeChoices.map((choice) => {
          const pressed = selected === choice;
          return (
            <button
              key={choice}
              type="button"
              aria-label={labels[choice]}
              aria-pressed={pressed}
              onClick={() => choose(choice)}
              className={`${base} ${pressed ? pressedClasses : unpressedClasses}`}
            >
              <svg
                aria-hidden="true"
                focusable="false"
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                {icons[choice]}
              </svg>
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}
