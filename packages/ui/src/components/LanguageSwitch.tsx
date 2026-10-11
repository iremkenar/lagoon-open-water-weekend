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

const linkClasses =
  "relative inline-flex h-8 w-8 items-center justify-center text-base underline-offset-4 before:absolute before:-inset-1.5 before:content-['']";

export function LanguageSwitch({ label, current, languages }: LanguageSwitchProps) {
  return (
    <nav aria-label={label}>
      <ul className="flex gap-3">
        {languages.map((language) => {
          const isCurrent = language.code === current;
          return (
            <li key={language.code}>
              <a
                href={language.href}
                lang={language.code}
                aria-label={`${language.code.toUpperCase()} ${language.label}`}
                hrefLang={language.code}
                aria-current={isCurrent ? 'true' : undefined}
                className={`${linkClasses} ${isCurrent ? 'font-bold underline' : 'hover:underline'}`}
              >
                {language.code.toUpperCase()}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
