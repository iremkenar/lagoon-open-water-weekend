import { getTranslations } from 'next-intl/server';
import { images, type ImageUsage } from '../lib/images';
import type { SiteLocale } from '../lib/format';

export async function PhotoCredits({ locale }: { locale: SiteLocale }) {
  const t = await getTranslations({ locale });
  const usage: Record<ImageUsage, string> = {
    home: t('credits.usage.home'),
    footer: t('credits.usage.footer'),
    courses: t('credits.usage.courses'),
    schedule: t('credits.usage.schedule'),
    startLists: t('credits.usage.startLists'),
    results: t('credits.usage.results'),
    photoCredits: t('credits.usage.photoCredits'),
    course1500m: t('credits.usage.course1500m'),
    course3km: t('credits.usage.course3km'),
    course6km: t('credits.usage.course6km'),
    courseRelay: t('credits.usage.courseRelay'),
    courseKids: t('credits.usage.courseKids'),
    mapBackdrop: t('credits.usage.mapBackdrop'),
  };
  const credits = images
    .filter(
      (image, index) => images.findIndex((other) => other.sourceUrl === image.sourceUrl) === index,
    )
    .map((image) => ({
      image,
      uses: images
        .filter((other) => other.sourceUrl === image.sourceUrl)
        .map((other) => usage[other.usage]),
    }));

  return (
    <ul className="space-y-4">
      {credits.map(({ image, uses }) => (
        <li key={image.id} className="border-border-strong border-b pb-3">
          <a
            href={image.sourceUrl}
            rel="noopener noreferrer"
            className="font-bold underline underline-offset-4"
          >
            {t('credits.by', { author: image.author, site: image.site })}
          </a>
          <p className="text-fg-muted mt-1">{t('credits.usedOn', { usage: uses.join('; ') })}</p>
          {image.mirrored ? <p className="text-fg-muted">{t('credits.mirrored')}</p> : null}
        </li>
      ))}
    </ul>
  );
}
