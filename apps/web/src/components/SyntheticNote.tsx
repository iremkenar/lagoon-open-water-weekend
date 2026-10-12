import { getTranslations } from 'next-intl/server';
import type { SiteLocale } from '../lib/format';

export async function SyntheticNote({ locale }: { locale: SiteLocale }) {
  const t = await getTranslations({ locale });
  return (
    <p className="border-border-strong bg-surface-subtle rounded-(--lg-radius) border-2 p-4">
      {t('people.syntheticNote')}
    </p>
  );
}
