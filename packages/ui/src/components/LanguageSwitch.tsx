export interface LanguageOption {
  code: string;
  label: string;
  href: string;
}

export interface LanguageSwitchProps {
  label: string;
  current: string;
  languages: readonly LanguageOption[];
}

export function LanguageSwitch({ label, current, languages }: LanguageSwitchProps) {
  return (
    <nav aria-label={label}>
      <ul className="flex flex-wrap gap-2">
        {languages.map((language) => {
          const isCurrent = language.code === current;
          return (
            <li key={language.code}>
              <a
                href={language.href}
                lang={language.code}
                hrefLang={language.code}
                aria-current={isCurrent ? 'true' : undefined}
                className={`inline-flex min-h-(--lg-space-touch) min-w-(--lg-space-touch) items-center justify-center rounded-(--lg-radius) border-2 px-4 py-2 font-bold ${
                  isCurrent
                    ? 'bg-accent text-on-accent border-button-border'
                    : 'bg-surface text-fg border-border-strong underline'
                }`}
              >
                {language.label}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
