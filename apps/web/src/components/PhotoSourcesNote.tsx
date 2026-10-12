import { getTranslations } from 'next-intl/server';
import type { SiteLocale } from '../lib/format';

export async function PhotoSourcesNote({ locale }: { locale: SiteLocale }) {
  const t = await getTranslations({ locale });
  return t.rich('footer.photos', {
    link: (chunks) => (
      <a href={`/${locale}/photo-credits`} className="font-bold underline underline-offset-4">
        {chunks}
      </a>
    ),
  });
}
