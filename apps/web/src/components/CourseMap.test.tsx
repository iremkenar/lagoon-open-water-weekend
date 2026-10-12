// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { courseMaps, pointShape } from '../lib/course-maps';
import {
  courseFinished,
  courseInProgress,
  courseUpcoming,
  type CourseViewData,
} from '../fixtures.test-helper';
import { documentOf, markupOf } from '../render.test-helper';

vi.mock('server-only', () => ({}));
vi.mock(
  'next-intl/server',
  async () => (await import('../intl-server.test-helper')).intlServerMock,
);

import { CourseMap } from './maps/CourseMap';

const text = (en: string, tr: string) => ({ en, tr });

const course3km: CourseViewData = {
  ...courseFinished,
  id: '3km',
  title: text('3 km swim', '3 km yüzme'),
  distanceMeters: 3000,
  mandatoryBuoy: true,
};
const courseRelay: CourseViewData = {
  ...courseFinished,
  id: 'relay',
  title: text('4x500 m relay', '4x500 m bayrak'),
  distanceMeters: 2000,
  timeLimitSeconds: null,
};

const allCourses: CourseViewData[] = [
  courseFinished,
  course3km,
  courseInProgress,
  courseRelay,
  courseUpcoming,
];
const locales = ['en', 'tr'] as const;

async function render(course: CourseViewData, locale: 'en' | 'tr' = 'en') {
  const markup = await markupOf(CourseMap({ course, locale }));
  return { markup, page: documentOf(markup) };
}

describe('there is a map for each of the five courses', () => {
  it('covers the fixtures with the same ids as the maps', () => {
    expect(allCourses.map((c) => c.id).sort()).toEqual(Object.keys(courseMaps).sort());
  });
});

describe.each(locales)('CourseMap in %s', (locale) => {
  it.each(allCourses.map((c) => [c.id, c] as const))(
    '%s: the drawing is an image with a title and a long description',
    async (_id, course) => {
      const { page } = await render(course, locale);
      const svg = page.querySelector('svg[role="img"]') as SVGElement;
      expect(svg).not.toBeNull();
      const [titleId, descId] = (svg.getAttribute('aria-labelledby') ?? '').split(' ');
      const title = page.getElementById(titleId ?? '')?.textContent ?? '';
      const description = page.getElementById(descId ?? '')?.textContent ?? '';
      expect(title.trim()).not.toBe('');
      expect(description.trim().length).toBeGreaterThan(80);
      expect(title).toContain(course.title[locale]);
      expect(description).toContain(course.title[locale]);
    },
  );

  it.each(allCourses.map((c) => [c.id, c] as const))(
    '%s: the description says the distance, the start and the finish and what is on the way',
    async (_id, course) => {
      const { page } = await render(course, locale);
      const description = page.querySelector('svg desc')?.textContent ?? '';
      expect(description).toMatch(/\d/);
      expect(description).toContain(course.startLocation[locale]);
      if (course.finishLocation[locale] !== course.startLocation[locale]) {
        expect(description).toContain(course.finishLocation[locale]);
      }
      expect(description.length).toBeGreaterThan(100);
    },
  );

  it.each(allCourses.map((c) => [c.id, c] as const))(
    '%s: shows the schematic note under the map',
    async (_id, course) => {
      const { page } = await render(course, locale);
      const note =
        locale === 'en'
          ? 'Schematic drawing, not to scale and not for navigation.'
          : 'Şematik çizim; ölçekli değildir ve yön bulmak için kullanılmaz.';
      const paragraphs = [...page.querySelectorAll('p')].map((p) => p.textContent);
      expect(paragraphs).toContain(note);
      const svgPosition = page.body.innerHTML.indexOf('</svg>');
      expect(page.body.innerHTML.lastIndexOf(note)).toBeGreaterThan(svgPosition);
    },
  );

  it.each(allCourses.map((c) => [c.id, c] as const))(
    '%s: has a legend with wording for every row',
    async (_id, course) => {
      const { page } = await render(course, locale);
      const rows = [...page.querySelectorAll('ol li')];
      expect(rows.length).toBeGreaterThan(3);
      for (const row of rows) expect(row.textContent?.trim().length).toBeGreaterThan(2);
    },
  );
});

describe('the map and its legend belong together', () => {
  it.each(allCourses.map((c) => [c.id, c] as const))(
    '%s: every legend number has a marker with the same kind, and the other way round',
    async (_id, course) => {
      const { page } = await render(course);
      const markers = [...page.querySelectorAll('svg[role="img"] [data-point]')];
      const rows = [...page.querySelectorAll('ol li[data-number]')];
      expect(markers.length).toBeGreaterThan(2);
      expect(rows.map((r) => r.getAttribute('data-number'))).toEqual(
        markers.map((m) => m.getAttribute('data-point')),
      );
      expect(rows.map((r) => r.getAttribute('data-kind'))).toEqual(
        markers.map((m) => m.getAttribute('data-kind')),
      );
    },
  );

  it.each(allCourses.map((c) => [c.id, c] as const))(
    '%s: every legend row has a symbol like the one in the map',
    async (_id, course) => {
      const { page } = await render(course);
      for (const row of page.querySelectorAll('ol li')) {
        const kind = row.getAttribute('data-kind') ?? '';
        const symbol = row.querySelector('svg [data-shape], svg [data-line]');
        expect(symbol, kind).not.toBeNull();
        if (kind in pointShape) {
          expect(symbol?.getAttribute('data-shape')).toBe(
            pointShape[kind as keyof typeof pointShape],
          );
          const inMap = page.querySelector(`svg[role="img"] [data-kind="${kind}"] [data-shape]`);
          expect(inMap?.getAttribute('data-shape')).toBe(symbol?.getAttribute('data-shape'));
        } else {
          const inMap = page.querySelector(`svg[role="img"] [data-line="${kind}"]`);
          expect(inMap, kind).not.toBeNull();
          expect(inMap?.getAttribute('stroke-dasharray')).toBe(
            symbol?.getAttribute('stroke-dasharray'),
          );
        }
      }
    },
  );

  it.each(allCourses.map((c) => [c.id, c] as const))(
    '%s: legend symbols and map symbols are hidden or named, never both',
    async (_id, course) => {
      const { page } = await render(course);
      for (const symbol of page.querySelectorAll('ol li > svg')) {
        expect(symbol.getAttribute('aria-hidden')).toBe('true');
      }
    },
  );
});

describe('the drawing', () => {
  it.each(allCourses.map((c) => [c.id, c] as const))(
    '%s: shows only numbers as text',
    async (_id, course) => {
      const { page } = await render(course);
      const texts = [...page.querySelectorAll('svg[role="img"] text')].map((t) => t.textContent);
      expect(texts.length).toBeGreaterThan(2);
      for (const value of texts) expect(value).toMatch(/^\d+$/);
    },
  );

  it.each(allCourses.map((c) => [c.id, c] as const))(
    '%s: has no script, image, link or external address',
    async (_id, course) => {
      const { markup } = await render(course);
      expect(markup).not.toMatch(/<(script|img|foreignObject|iframe|a)\b/);
      expect(markup).not.toMatch(/https?:\/\//);
      expect(markup).not.toMatch(/\bon[a-z]+=/);
    },
  );

  it.each(allCourses.map((c) => [c.id, c] as const))(
    '%s: takes its colours from the tokens through classes only',
    async (_id, course) => {
      const { markup } = await render(course);
      expect(markup).not.toMatch(/#[0-9a-f]{3,6}\b|rgb\(|hsl\(/i);
      expect(markup).not.toMatch(/\b(fill|stroke)="(?!none)/);
    },
  );

  it.each(allCourses.map((c) => [c.id, c] as const))(
    '%s: stays small, under 10 KB of markup',
    async (_id, course) => {
      const { markup } = await render(course);
      expect(Buffer.byteLength(markup)).toBeLessThan(10 * 1024);
    },
  );
});

describe('what is on each course', () => {
  it('shows the feeding point on the 6 km only', async () => {
    for (const course of allCourses) {
      const { page } = await render(course);
      const has = page.querySelector('svg[role="img"] [data-kind="feeding"]') !== null;
      expect(has, course.id).toBe(course.id === '6km');
    }
  });

  it('says in the legend that a swim buoy is mandatory, for courses where it is', async () => {
    for (const course of allCourses) {
      const english = (await render(course, 'en')).page.body.textContent ?? '';
      expect(english.includes('A swim buoy is mandatory on this course.'), course.id).toBe(
        course.mandatoryBuoy,
      );
      const turkish = (await render(course, 'tr')).page.body.textContent ?? '';
      expect(turkish.includes('Bu parkurda yüzme şamandırası zorunludur.'), course.id).toBe(
        course.mandatoryBuoy,
      );
    }
  });

  it('uses the place names of the course in the start and finish rows', async () => {
    const { page } = await render(courseInProgress, 'tr');
    const rows = [...page.querySelectorAll('ol li')].map((r) => r.textContent);
    expect(rows.some((r) => r?.includes('Başlangıç: Kelebekler Vadisi'))).toBe(true);
    expect(rows.some((r) => r?.includes('Bitiş: 1 No’lu Plaj'))).toBe(true);
  });

  it('is a labelled region with a heading', async () => {
    const { page } = await render(courseFinished, 'en');
    const section = page.querySelector('section');
    expect(section?.getAttribute('aria-labelledby')).toBe(page.querySelector('h2')?.id);
    expect(page.querySelector('h2')?.textContent).toBe('Course map');
  });
});

describe('the structure around the drawing', () => {
  it('names the legend list', async () => {
    for (const locale of ['en', 'tr'] as const) {
      const { page } = await render(courseFinished, locale);
      const label = page.querySelector('ol')?.getAttribute('aria-label') ?? '';
      expect(label).toBe(locale === 'en' ? 'Legend' : 'Gösterge');
    }
  });

  it('prints its own numbers, so the browser must not number the list again', async () => {
    const { page } = await render(courseFinished);
    expect(page.querySelector('ol')?.className).toContain('list-none');
  });

  it('announces the title of the map once, not again in a caption', async () => {
    const { page } = await render(courseFinished);
    expect(page.querySelector('figcaption')).toBeNull();
    expect(page.querySelectorAll('[role="img"]')).toHaveLength(1);
  });

  it('points the drawing at its own title and description', async () => {
    const { page } = await render(courseInProgress);
    const svg = page.querySelector('svg[role="img"]') as Element;
    const [titleId, descId] = (svg.getAttribute('aria-labelledby') ?? '').split(' ');
    expect(page.getElementById(titleId ?? '')?.tagName.toLowerCase()).toBe('title');
    expect(page.getElementById(descId ?? '')?.tagName.toLowerCase()).toBe('desc');
    expect(page.getElementById(titleId ?? '')?.closest('svg')).toBe(svg);
  });

  it('puts the Turkish shuttle legend in plain words', async () => {
    const { page } = await render(courseInProgress, 'tr');
    expect(page.body.textContent).toContain('kesik noktalı çizgi');
  });
});

describe('the photo behind the drawing', () => {
  it.each(allCourses.map((c) => [c.id, c] as const))(
    '%s: has exactly one image, a decorative same-origin copy of the backdrop',
    async (_id, course) => {
      const { page, markup } = await render(course);
      const images = page.querySelectorAll('svg[role="img"] image');
      expect(images).toHaveLength(1);
      expect(markup.match(/<image\b/g)).toHaveLength(1);
      expect(images[0]?.getAttribute('href')).toBe('/images/map-backdrop.webp');
      expect(images[0]?.getAttribute('aria-hidden')).toBe('true');
      expect(images[0]?.getAttribute('data-slot')).toBe('background');
      expect(markup).not.toMatch(/https?:\/\//);
    },
  );

  it.each(allCourses.map((c) => [c.id, c] as const))(
    '%s: has a dark band behind the photo, so the diagram stands alone without it',
    async (_id, course) => {
      const { page } = await render(course);
      const svg = page.querySelector('svg[role="img"]') as Element;
      const band = svg.querySelector('rect');
      expect(band?.getAttribute('class')).toContain('fill-surface-inverse');
      const children = [...svg.children];
      expect(children.indexOf(band as Element)).toBeLessThan(
        children.findIndex((c) => c.tagName === 'image'),
      );
    },
  );

  it('shows a different part of the photo on each of the five maps', async () => {
    const places = new Set<string>();
    for (const course of allCourses) {
      const { page } = await render(course);
      const image = page.querySelector('svg[role="img"] image') as Element;
      places.add(['x', 'y', 'width', 'height'].map((a) => image.getAttribute(a)).join('|'));
    }
    expect(places.size).toBe(5);
  });

  it('covers the whole drawing with the photo, at any zoom', async () => {
    for (const course of allCourses) {
      const { page } = await render(course);
      const image = page.querySelector('svg[role="img"] image') as Element;
      const [x, y, width, height] = ['x', 'y', 'width', 'height'].map((a) =>
        Number(image.getAttribute(a)),
      );
      expect(x).toBeLessThanOrEqual(0);
      expect(y).toBeLessThanOrEqual(0);
      expect((x as number) + (width as number)).toBeGreaterThanOrEqual(400);
      expect((y as number) + (height as number)).toBeGreaterThanOrEqual(240);
    }
  });

  it.each(allCourses.map((c) => [c.id, c] as const))(
    '%s: draws every line as a white line over a wider dark outline',
    async (_id, course) => {
      const { page } = await render(course);
      for (const line of page.querySelectorAll('svg[role="img"] path[data-line]')) {
        const kind = line.getAttribute('data-line');
        const outline = page.querySelector(
          `svg[role="img"] path[data-outline="${kind}"]`,
        ) as Element;
        expect(outline, String(kind)).not.toBeNull();
        expect(outline.getAttribute('d')).toBe(line.getAttribute('d'));
        expect(outline.getAttribute('class')).toContain('stroke-surface-inverse');
        expect(line.getAttribute('class')).toContain('stroke-fg-inverse');
        expect(Number(outline.getAttribute('stroke-width'))).toBeGreaterThanOrEqual(
          1.5 * Number(line.getAttribute('stroke-width')),
        );
        expect(outline.getAttribute('stroke-dasharray')).toBe(
          line.getAttribute('stroke-dasharray'),
        );
      }
    },
  );

  it.each(allCourses.map((c) => [c.id, c] as const))(
    '%s: gives every marker a dark outline',
    async (_id, course) => {
      const { page } = await render(course);
      for (const marker of page.querySelectorAll('svg[role="img"] [data-point] [data-shape]')) {
        expect(marker.outerHTML, marker.getAttribute('data-shape') ?? '').toContain(
          'stroke-surface-inverse',
        );
        expect(marker.outerHTML).toContain('fill-fg-inverse');
      }
    },
  );

  it.each(locales)(
    'says in the description in %s that the route is drawn over an aerial photograph and is schematic',
    async (locale) => {
      for (const course of allCourses) {
        const { page } = await render(course, locale);
        const description = page.querySelector('svg desc')?.textContent ?? '';
        expect(description).toContain(
          locale === 'en'
            ? 'The route is drawn over an aerial photograph and is schematic.'
            : 'Rota bir hava fotoğrafının üzerine çizilmiştir ve şematiktir.',
        );
      }
    },
  );

  it.each(allCourses.map((c) => [c.id, c] as const))(
    '%s: draws every outline before any white line, so no line is cut by the outline of another',
    async (_id, course) => {
      const { page } = await render(course);
      const paths = [
        ...page.querySelectorAll(
          'svg[role="img"] path[data-outline], svg[role="img"] path[data-line]',
        ),
      ];
      const lastOutline = Math.max(
        ...paths.map((p, i) => (p.hasAttribute('data-outline') ? i : -1)),
      );
      const firstLine = paths.findIndex((p) => p.hasAttribute('data-line'));
      expect(lastOutline).toBeLessThan(firstLine);
    },
  );

  it('keeps the gaps of the dashed lines open: dashed outlines have flat ends, the solid outline a round one', async () => {
    const { page } = await render(courseInProgress);
    for (const outline of page.querySelectorAll('svg[role="img"] path[data-outline]')) {
      const dashed = outline.hasAttribute('stroke-dasharray');
      expect(outline.getAttribute('stroke-linecap')).toBe(dashed ? 'butt' : 'round');
    }
  });

  it.each(allCourses.map((c) => [c.id, c] as const))(
    '%s: shows each legend symbol on a dark chip, so white symbols stay visible on any page background',
    async (_id, course) => {
      const { page } = await render(course);
      for (const symbol of page.querySelectorAll('ol li > svg')) {
        const chip = symbol.querySelector('rect[data-chip]');
        expect(chip?.getAttribute('class')).toContain('fill-surface-inverse');
      }
    },
  );
});
