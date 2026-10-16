import { pickLocalized, type RouterOutputs } from '@lagoon/shared';
import type { SiteLocale } from './format';
import { pageUrl } from './site';

type EventView = RouterOutputs['event']['get'];
type CourseData = RouterOutputs['courses']['byId'];

const context = 'https://schema.org';

function place(name: string) {
  return { '@type': 'Place', name };
}

function courseEvent(course: CourseData, locale: SiteLocale, base: string) {
  return {
    '@type': 'SportsEvent',
    name: pickLocalized(course.title, locale),
    url: pageUrl(base, locale, `/courses/${encodeURIComponent(course.id)}`),
    ...(course.startsAt === null ? {} : { startDate: course.startsAt }),
    location: place(pickLocalized(course.startLocation, locale)),
  };
}

export interface EventJsonLdInput {
  event: EventView;
  courses: readonly CourseData[];
  locale: SiteLocale;
  base: string;
  description: string;
}

export function eventJsonLd({ event, courses, locale, base, description }: EventJsonLdInput) {
  return {
    '@context': context,
    '@type': 'SportsEvent',
    name: event.name,
    description,
    url: pageUrl(base, locale, ''),
    startDate: event.raceWeekend.first,
    endDate: event.raceWeekend.last,
    eventStatus: 'https://schema.org/EventScheduled',
    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    inLanguage: locale,
    location: {
      ...place('Ölüdeniz'),
      address: { '@type': 'PostalAddress', addressLocality: 'Ölüdeniz', addressCountry: 'TR' },
    },
    subEvent: courses.map((course) => courseEvent(course, locale, base)),
  };
}

export interface CourseJsonLdInput {
  course: CourseData;
  event: Pick<EventView, 'name'>;
  locale: SiteLocale;
  base: string;
}

export function courseJsonLd({ course, event, locale, base }: CourseJsonLdInput) {
  return {
    '@context': context,
    ...courseEvent(course, locale, base),
    description: pickLocalized(course.description, locale),
    inLanguage: locale,
    superEvent: { '@type': 'SportsEvent', name: event.name, url: pageUrl(base, locale, '') },
  };
}

export function breadcrumbJsonLd(items: readonly { name: string; url: string }[]) {
  return {
    '@context': context,
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: item.url,
    })),
  };
}
