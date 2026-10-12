// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Suspense } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { courseFinished } from './fixtures.test-helper';
import { elementsOf, type FoundElement } from './element-tree.test-helper';

vi.mock('server-only', () => ({}));
vi.mock('next-intl/server', async () => (await import('./intl-server.test-helper')).intlServerMock);

const notFoundSignal = Object.assign(new Error('NEXT_HTTP_ERROR_FALLBACK;404'), {
  digest: 'NEXT_HTTP_ERROR_FALLBACK;404',
});
vi.mock('next/navigation', () => ({
  notFound: () => {
    throw notFoundSignal;
  },
}));

const api = { getCourse: vi.fn(), getEvent: vi.fn() };
vi.mock('./lib/api', () => ({
  getCourse: (id: string) => api.getCourse(id),
  getEvent: () => api.getEvent(),
}));

import CoursePage, {
  generateMetadata as courseMetadata,
} from './app/[locale]/courses/[courseId]/page';
import CoursesPage, { generateMetadata as coursesMetadata } from './app/[locale]/courses/page';
import HomePage, { generateMetadata as homeMetadata } from './app/[locale]/page';
import SchedulePage, { generateMetadata as scheduleMetadata } from './app/[locale]/schedule/page';

const name = (e: FoundElement) => (typeof e.type === 'function' ? e.type.name : '');
const named = (tree: FoundElement[], wanted: string) => tree.filter((e) => name(e) === wanted);
const suspended = (tree: FoundElement[]) => tree.filter((e) => e.type === Suspense);

async function homeTree(locale = 'en', hero?: string) {
  return elementsOf(
    await HomePage({
      params: Promise.resolve({ locale }),
      searchParams: Promise.resolve(hero === undefined ? {} : { hero }),
    }),
  );
}
async function coursesTree(locale = 'en') {
  return elementsOf(await CoursesPage({ params: Promise.resolve({ locale }) }));
}
async function scheduleTree(locale = 'en') {
  return elementsOf(await SchedulePage({ params: Promise.resolve({ locale }) }));
}
async function courseTree(courseId: string, locale = 'en') {
  return elementsOf(await CoursePage({ params: Promise.resolve({ locale, courseId }) }));
}

function fallbackLabel(boundary: FoundElement): unknown {
  const skeleton = elementsOf(boundary.props.fallback).find((e) => name(e) === 'Skeleton');
  return skeleton?.props.label;
}

beforeEach(() => {
  process.env.SITE_URL = 'https://lagoon.example';
  delete process.env.ALLOW_INDEXING;
  api.getCourse.mockReset();
  api.getEvent.mockReset();
  api.getEvent.mockResolvedValue({ timeZone: 'Europe/Istanbul' });
});

describe.each([
  [
    'home',
    (locale: string) =>
      HomePage({ params: Promise.resolve({ locale }), searchParams: Promise.resolve({}) }),
  ],
  ['courses', (locale: string) => CoursesPage({ params: Promise.resolve({ locale }) })],
  ['schedule', (locale: string) => SchedulePage({ params: Promise.resolve({ locale }) })],
])('the %s page', (_name, render) => {
  it.each(['de', 'EN', ''])('answers 404 for the locale "%s"', async (locale) => {
    await expect(render(locale)).rejects.toBe(notFoundSignal);
  });
});

describe('the home page', () => {
  it('has the event name as its one level-one heading, from the message file', async () => {
    const heroes = named(await homeTree(), 'Hero');
    expect(heroes).toHaveLength(1);
    expect(heroes[0]?.props.title).toBe('Lagoon Open Water Weekend');
  });

  it('offers two large entry tiles, to the courses and the schedule in the same language', async () => {
    const tiles = named(await homeTree('tr'), 'EntryTile');
    expect(tiles.map((t) => t.props.href)).toEqual(['/tr/courses', '/tr/schedule']);
    expect(tiles.map((t) => t.props.title)).toEqual(['Parkurlar', 'Program']);
  });

  it('streams the course cards and the key dates, each behind its own loading skeleton', async () => {
    const tree = await homeTree();
    const boundaries = suspended(tree).filter((b) => b.props.fallback !== null);
    expect(boundaries.map(fallbackLabel)).toEqual(['Loading courses', 'Loading key dates']);
    expect(named(tree, 'CourseCards')[0]?.props.locale).toBe('en');
    expect(named(tree, 'KeyDatesSection')[0]?.props.locale).toBe('en');
  });

  it('shows no sample results and leaves the demo notice to the footer', async () => {
    const tree = await homeTree();
    expect(named(tree, 'ResultsTable')).toHaveLength(0);
    expect(JSON.stringify(tree.map((e) => e.props.children))).not.toContain(
      'Demo only. This is not a timing or safety system.',
    );
  });
});

describe('the courses page', () => {
  it('has a compact hero with the page title and a lead', async () => {
    const [hero] = named(await coursesTree('tr'), 'Hero');
    expect(hero?.props.title).toBe('Parkurlar');
    expect(hero?.props.compact).toBe(true);
    expect(hero?.props.lead).toBe('Bir mesafe seçin. Her kartta yarışın güncel durumu görünür.');
  });

  it('streams the course cards behind a skeleton, with card headings one level under the page title', async () => {
    const tree = await coursesTree();
    expect(suspended(tree).map(fallbackLabel)).toEqual(['Loading courses']);
    const [cards] = named(tree, 'CourseCards');
    expect(cards?.props.headingLevel).toBe(2);
    expect(cards?.props.locale).toBe('en');
  });
});

describe('the schedule page', () => {
  it('has a compact hero titled Schedule', async () => {
    const [hero] = named(await scheduleTree(), 'Hero');
    expect(hero?.props.title).toBe('Schedule');
    expect(hero?.props.compact).toBe(true);
  });

  it('streams the days behind a skeleton', async () => {
    const tree = await scheduleTree('tr');
    expect(suspended(tree).map(fallbackLabel)).toEqual(['Program yükleniyor']);
    expect(named(tree, 'ScheduleSection')[0]?.props.locale).toBe('tr');
  });
});

describe('the course page', () => {
  beforeEach(() => {
    api.getCourse.mockResolvedValue(courseFinished);
  });

  it('asks the API for the course in the address', async () => {
    await courseTree('1500m');
    expect(api.getCourse).toHaveBeenCalledWith('1500m');
  });

  it('answers 404 for an unknown course', async () => {
    api.getCourse.mockRejectedValue(notFoundSignal);
    await expect(courseTree('nope')).rejects.toBe(notFoundSignal);
  });

  it('answers 404 for an unsupported locale without asking the API', async () => {
    await expect(courseTree('1500m', 'de')).rejects.toBe(notFoundSignal);
    expect(api.getCourse).not.toHaveBeenCalled();
  });

  it('lets any other failure reach the error page', async () => {
    api.getCourse.mockRejectedValue(new Error('down'));
    await expect(courseTree('1500m')).rejects.toThrow('down');
  });

  it('titles the page with the course name in the page language', async () => {
    expect(named(await courseTree('1500m'), 'Hero')[0]?.props.title).toBe('1.5 km swim');
    expect(named(await courseTree('1500m', 'tr'), 'Hero')[0]?.props.title).toBe('1,5 km yüzme');
  });

  it('shows a breadcrumb trail from the home page through the courses', async () => {
    const [crumbs] = named(await courseTree('1500m'), 'Breadcrumbs');
    expect(crumbs?.props.label).toBe('Breadcrumb');
    expect(crumbs?.props.items).toEqual([
      { label: 'Home', href: '/en' },
      { label: 'Courses', href: '/en/courses' },
      { label: '1.5 km swim' },
    ]);
  });

  it('shows the details, and streams the sessions behind a skeleton', async () => {
    const tree = await courseTree('1500m');
    expect(named(tree, 'CourseDetails')[0]?.props.course).toEqual(courseFinished);
    expect(suspended(tree).map(fallbackLabel)).toEqual(['Loading the sessions']);
    expect(named(tree, 'CourseSessions')[0]?.props).toMatchObject({
      courseId: '1500m',
      locale: 'en',
    });
  });
});

describe('the error pages', () => {
  const routes = [
    'app/[locale]/error.tsx',
    'app/[locale]/schedule/error.tsx',
    'app/[locale]/courses/error.tsx',
    'app/[locale]/courses/[courseId]/error.tsx',
  ];

  it.each(routes)('%s is a client component that shows the shared error page', (route) => {
    const source = readFileSync(join(import.meta.dirname, route), 'utf8');
    expect(source.trimStart().startsWith("'use client'")).toBe(true);
    expect(source).toMatch(/RouteError as default|export default function[\s\S]*RouteError/);
  });
});

const jsonLdOf = (tree: FoundElement[]) =>
  named(tree, 'JsonLd').map((e) => e.props.data as Record<string, unknown>);

describe('page titles and metadata', () => {
  const params = (locale: string) => ({ params: Promise.resolve({ locale }) });
  const courseParams = (locale: string, courseId: string) => ({
    params: Promise.resolve({ locale, courseId }),
  });

  it.each([
    ['en', 'Schedule', 'Courses'],
    ['tr', 'Program', 'Parkurlar'],
  ])(
    'gives the schedule and courses pages their own titles in %s',
    async (locale, schedule, courses) => {
      expect((await scheduleMetadata(params(locale))).title).toBe(schedule);
      expect((await coursesMetadata(params(locale))).title).toBe(courses);
    },
  );

  it('leaves the home page to the site title from the layout', async () => {
    expect(await homeMetadata(params('en'))).not.toHaveProperty('title');
  });

  it.each([
    ['en', '1.5 km swim', 'A loop along the lagoon.'],
    ['tr', '1,5 km yüzme', 'Lagün boyunca bir tur.'],
  ])('titles a course page with the course name in %s', async (locale, title, description) => {
    api.getCourse.mockResolvedValue(courseFinished);
    const meta = await courseMetadata(courseParams(locale, '1500m'));
    expect(meta.title).toBe(title);
    expect(meta.description).toBe(description);
  });

  it('builds canonical and alternate addresses from SITE_URL, not from the request', async () => {
    api.getCourse.mockResolvedValue(courseFinished);
    const meta = await courseMetadata(courseParams('tr', '1500m'));
    expect(meta.alternates?.canonical).toBe('https://lagoon.example/tr/courses/1500m');
    expect(meta.alternates?.languages).toEqual({
      tr: 'https://lagoon.example/tr/courses/1500m',
      en: 'https://lagoon.example/en/courses/1500m',
      'x-default': 'https://lagoon.example/en/courses/1500m',
    });
    expect((await homeMetadata(params('en'))).alternates?.canonical).toBe(
      'https://lagoon.example/en',
    );
    expect((await scheduleMetadata(params('en'))).alternates?.canonical).toBe(
      'https://lagoon.example/en/schedule',
    );
    expect((await coursesMetadata(params('en'))).alternates?.canonical).toBe(
      'https://lagoon.example/en/courses',
    );
  });

  it('shares each page as text only', async () => {
    const meta = await scheduleMetadata(params('en'));
    expect(meta.openGraph).toMatchObject({ type: 'website', title: 'Schedule' });
    expect(meta.openGraph).not.toHaveProperty('images');
  });

  it('keeps search engines out unless indexing is on', async () => {
    expect((await scheduleMetadata(params('en'))).robots).toEqual({ index: false, follow: false });
    process.env.ALLOW_INDEXING = '1';
    expect((await scheduleMetadata(params('en'))).robots).toEqual({ index: true, follow: true });
  });

  it('answers 404 for an unsupported locale or an unknown course', async () => {
    await expect(scheduleMetadata(params('de'))).rejects.toBe(notFoundSignal);
    api.getCourse.mockRejectedValue(notFoundSignal);
    await expect(courseMetadata(courseParams('en', 'nope'))).rejects.toBe(notFoundSignal);
  });
});

describe('structured data on the pages', () => {
  it('describes the weekend on the home page, streamed after the shell', async () => {
    const tree = await homeTree();
    const boundary = suspended(tree).find(
      (b) => named(elementsOf(b.props.children), 'EventStructuredData').length > 0,
    );
    expect(boundary).toBeDefined();
    expect(named(tree, 'EventStructuredData')[0]?.props.locale).toBe('en');
  });

  it('gives the schedule and courses pages a breadcrumb trail', async () => {
    const [schedule] = jsonLdOf(await scheduleTree());
    expect(schedule?.['@type']).toBe('BreadcrumbList');
    expect(schedule?.itemListElement).toEqual([
      { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://lagoon.example/en' },
      {
        '@type': 'ListItem',
        position: 2,
        name: 'Schedule',
        item: 'https://lagoon.example/en/schedule',
      },
    ]);
    const [courses] = jsonLdOf(await coursesTree('tr'));
    expect(courses?.itemListElement).toEqual([
      { '@type': 'ListItem', position: 1, name: 'Ana sayfa', item: 'https://lagoon.example/tr' },
      {
        '@type': 'ListItem',
        position: 2,
        name: 'Parkurlar',
        item: 'https://lagoon.example/tr/courses',
      },
    ]);
  });

  it('describes the course as a sports event and gives it a breadcrumb trail', async () => {
    api.getCourse.mockResolvedValue(courseFinished);
    api.getEvent.mockResolvedValue({ ...(await api.getEvent()), name: 'Test weekend' });
    const [course, trail] = jsonLdOf(await courseTree('1500m'));
    expect(course).toMatchObject({ '@type': 'SportsEvent', name: '1.5 km swim' });
    expect(trail?.['@type']).toBe('BreadcrumbList');
    expect((trail?.itemListElement as unknown[]).length).toBe(3);
  });
});

const backgroundOf = (tree: FoundElement[]) => {
  const [hero] = named(tree, 'Hero');
  return elementsOf(hero?.props.background)[0];
};

describe('photos in the page headers', () => {
  it('shows the first hero photo on the home page, loaded early and as wide as the screen', async () => {
    const background = backgroundOf(await homeTree());
    expect(name(background as FoundElement)).toBe('PhotoBackground');
    expect(background?.props.imageId).toBe('hero-a');
    expect(background?.props.priority).toBe(true);
  });

  it('shows the alternative hero photo when the address asks for it', async () => {
    expect(backgroundOf(await homeTree('en', 'b'))?.props.imageId).toBe('hero-b');
  });

  it.each(['c', '', 'hero-b', '<script>'])('ignores the hero choice "%s"', async (choice) => {
    expect(backgroundOf(await homeTree('en', choice))?.props.imageId).toBe('hero-a');
  });

  it('ignores a repeated hero choice it cannot read', async () => {
    const tree = elementsOf(
      await HomePage({
        params: Promise.resolve({ locale: 'en' }),
        searchParams: Promise.resolve({ hero: ['b', 'a'] }),
      }),
    );
    expect(backgroundOf(tree)?.props.imageId).toBe('hero-a');
  });

  it.each([
    ['1500m', 'course-1500m'],
    ['6km', 'course-6km'],
  ])('shows its own photo on the %s course page', async (courseId, imageId) => {
    api.getCourse.mockResolvedValue({ ...courseFinished, id: courseId });
    const background = backgroundOf(await courseTree(courseId));
    expect(background?.props.imageId).toBe(imageId);
    expect(background?.props.priority).toBe(true);
  });

  it('shows no photo on a course without one', async () => {
    api.getCourse.mockResolvedValue({ ...courseFinished, id: 'orphan' });
    const [hero] = named(await courseTree('orphan'), 'Hero');
    expect(hero?.props.background).toBeUndefined();
  });

  it('shows no photo on the courses and schedule pages', async () => {
    expect(named(await coursesTree(), 'Hero')[0]?.props.background).toBeUndefined();
    expect(named(await scheduleTree(), 'Hero')[0]?.props.background).toBeUndefined();
  });
});
