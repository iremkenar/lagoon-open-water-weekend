'use client';

import { useId, useState } from 'react';
import { themeChoices, themeCookieString, type ThemeChoice } from '../theme-preference';

export interface ThemeSwitchProps {
  legend: string;
  labels: Record<ThemeChoice, string>;
  initial: ThemeChoice;
}

function applyChoice(choice: ThemeChoice): void {
  const root = document.documentElement;
  if (choice === 'system') delete root.dataset.theme;
  else root.dataset.theme = choice;
  document.cookie = themeCookieString(choice, { secure: window.location.protocol === 'https:' });
}

export function ThemeSwitch({ legend, labels, initial }: ThemeSwitchProps) {
  const groupName = useId();
  const [selected, setSelected] = useState<ThemeChoice>(initial);

  return (
    <fieldset role="radiogroup" className="min-w-0">
      <legend className="mb-2 font-bold">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {themeChoices.map((choice) => (
          <label key={choice} className="relative">
            <input
              type="radio"
              name={groupName}
              value={choice}
              checked={selected === choice}
              onChange={() => {
                setSelected(choice);
                applyChoice(choice);
              }}
              className="peer sr-only"
            />
            <span className="bg-surface text-fg border-border-strong peer-checked:bg-accent peer-checked:text-on-accent peer-checked:border-button-border peer-focus-visible:outline-focus-ring inline-flex min-h-(--lg-space-touch) min-w-(--lg-space-touch) cursor-pointer items-center justify-center rounded-(--lg-radius) border-2 px-4 py-2 font-bold peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2">
              {labels[choice]}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
