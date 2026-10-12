import { expect, test, type Page } from '@playwright/test';
import { expectNoAccessibilityViolations, setThemeCookie, themes, type Theme } from './helpers';

const locales = ['en', 'tr'] as const;
const courseIds = ['1500m', '3km', '6km', 'relay', 'kids'] as const;

const note = {
  en: 'Schematic drawing, not to scale and not for navigation.',
  tr: 'Şematik çizim; ölçekli değildir ve yön bulmak için kullanılmaz.',
} as const;
const mapHeading = { en: 'Course map', tr: 'Parkur haritası' } as const;
const sessionsHeading = { en: 'When and where', tr: 'Ne zaman ve nerede' } as const;
const counts: Record<(typeof courseIds)[number], { points: number; feeding: number }> = {
  '1500m': { points: 5, feeding: 0 },
  '3km': { points: 6, feeding: 0 },
  '6km': { points: 6, feeding: 1 },
  relay: { points: 6, feeding: 0 },
  kids: { points: 4, feeding: 0 },
};

const mapSvg = (page: Page) => page.locator('main svg[role="img"]');

async function open(page: Page, locale: (typeof locales)[number], courseId: string) {
  await page.goto(`/${locale}/courses/${courseId}`);
  await expect(mapSvg(page)).toBeVisible();
}

for (const locale of locales) {
  for (const courseId of courseIds) {
    test.describe(`the map of ${courseId} in ${locale}`, () => {
      test('is an image with a title and a long description', async ({ page }) => {
        await open(page, locale, courseId);
        const svg = mapSvg(page);
        const [titleId, descId] = ((await svg.getAttribute('aria-labelledby')) ?? '').split(' ');
        const title = (await page.locator(`[id="${titleId}"]`).textContent()) ?? '';
        const description = (await page.locator(`[id="${descId}"]`).textContent()) ?? '';
        expect(title.trim()).not.toBe('');
        expect(description.trim().length).toBeGreaterThan(100);
        await expect(page.getByRole('img', { name: new RegExp(title) })).toHaveCount(1);
      });

      test('has a legend with a row for every marker and line, and shows the note', async ({
        page,
      }) => {
        await open(page, locale, courseId);
        const section = page.locator('main section', {
          has: page.getByRole('heading', { level: 2, name: mapHeading[locale] }),
        });
        const markers = section.locator('svg[role="img"] [data-point]');
        await expect(markers).toHaveCount(counts[courseId].points);
        await expect(section.locator('ol li[data-number]')).toHaveCount(counts[courseId].points);
        await expect(section.locator('svg[role="img"] [data-kind="feeding"]')).toHaveCount(
          counts[courseId].feeding,
        );
        await expect(section.getByText(note[locale], { exact: true })).toBeVisible();
      });

      test('sits between the facts and "When and where"', async ({ page }) => {
        await open(page, locale, courseId);
        const y = async (name: string) =>
          (await page.getByRole('heading', { level: 2, name }).boundingBox())?.y ?? -1;
        const facts = (await page.locator('main dl').first().boundingBox())?.y ?? -1;
        const map = await y(mapHeading[locale]);
        const sessions = await y(sessionsHeading[locale]);
        expect(map).toBeGreaterThan(facts);
        expect(sessions).toBeGreaterThan(map);
      });

      test('is plain markup: no script, image, link or event handler in the map section', async ({
        page,
      }) => {
        await open(page, locale, courseId);
        const section = page.locator('main section', {
          has: page.getByRole('heading', { level: 2, name: mapHeading[locale] }),
        });
        const html = await section.innerHTML();
        expect(html).not.toMatch(/<(script|image|img|foreignObject|iframe|a)\b/);
        expect(html).not.toMatch(/\bon[a-z]+=/);
        expect(html).not.toMatch(/https?:\/\//);
        await expect(section.locator('svg[role="img"] text')).toHaveText(
          Array.from({ length: counts[courseId].points }, (_, i) => String(i + 1)),
        );
      });
    });
  }
}

test('shows each kind of point with its own shape, in the legend and in the map', async ({
  page,
}) => {
  await open(page, 'en', '6km');
  const shapes = await page
    .locator('main svg[role="img"] [data-point]')
    .evaluateAll((nodes) =>
      nodes.map((node) => [
        node.getAttribute('data-kind'),
        node.querySelector('[data-shape]')?.getAttribute('data-shape'),
      ]),
    );
  const byKind = new Map(shapes.map(([kind, shape]) => [kind, shape]));
  expect(Object.fromEntries(byKind)).toEqual({
    start: 'square',
    checkpoint: 'triangle',
    feeding: 'diamond',
    buoy: 'circle',
    finish: 'flag',
  });
  await expect(page.locator('main svg[role="img"] [data-line="safetyLine"]')).toHaveAttribute(
    'stroke-dasharray',
    /.+/,
  );
  await expect(page.locator('main svg[role="img"] [data-line="shuttle"]')).toHaveAttribute(
    'stroke-dasharray',
    /.+/,
  );
  await expect(page.locator('main svg[role="img"] [data-line="swimRoute"]')).not.toHaveAttribute(
    'stroke-dasharray',
    /.*/,
  );
});

test('says in the legend that a swim buoy is mandatory on the 3 km and the 6 km only', async ({
  page,
}) => {
  const rule = 'A swim buoy is mandatory on this course.';
  for (const [courseId, expected] of [
    ['1500m', 0],
    ['3km', 1],
    ['6km', 1],
    ['relay', 0],
    ['kids', 0],
  ] as const) {
    await open(page, 'en', courseId);
    await expect(page.getByText(rule, { exact: true }), courseId).toHaveCount(expected);
  }
});

function luminance(rgb: string): number {
  const [r, g, b] = (rgb.match(/\d+(\.\d+)?/g) ?? []).slice(0, 3).map(Number) as [
    number,
    number,
    number,
  ];
  const channel = (value: number) => {
    const scaled = value / 255;
    return scaled <= 0.03928 ? scaled / 12.92 : ((scaled + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

function contrast(a: string, b: string): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (light + 0.05) / (dark + 0.05);
}

for (const theme of themes) {
  const needed = theme === 'high-contrast' ? 7 : 3;

  test(`the drawn graphics reach ${needed}:1 against the map in the ${theme} theme`, async ({
    page,
    context,
    baseURL,
  }) => {
    await setThemeCookie(context, theme as Theme, baseURL ?? '');
    await open(page, 'en', '6km');
    const colours = await page.evaluate(() => {
      const svg = document.querySelector('main svg[role="img"]') as SVGElement;
      const style = (selector: string, property: 'fill' | 'stroke') =>
        getComputedStyle(svg.querySelector(selector) as Element)[property];
      return {
        map: style('rect', 'fill'),
        shore: style('path:not([data-line])', 'fill'),
        swimRoute: style('[data-line="swimRoute"]', 'stroke'),
        safetyLine: style('[data-line="safetyLine"]', 'stroke'),
        shuttle: style('[data-line="shuttle"]', 'stroke'),
        marker: style('[data-kind="feeding"] [data-shape]', 'fill'),
        outline: style('[data-shape="square"]', 'stroke'),
      };
    });
    for (const line of ['swimRoute', 'safetyLine', 'shuttle', 'marker'] as const) {
      expect(contrast(colours[line], colours.map), line).toBeGreaterThanOrEqual(needed);
    }
    expect(contrast(colours.marker, colours.shore)).toBeGreaterThanOrEqual(needed);
    expect(contrast(colours.safetyLine, colours.shore)).toBeGreaterThanOrEqual(needed);
  });

  for (const locale of locales) {
    for (const courseId of courseIds) {
      test(`/${locale}/courses/${courseId} with its map in the ${theme} theme has no accessibility violations`, async ({
        page,
        context,
        baseURL,
      }) => {
        await setThemeCookie(context, theme as Theme, baseURL ?? '');
        await open(page, locale, courseId);
        await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
        await expectNoAccessibilityViolations(page);
      });
    }
  }
}

test.describe('the maps at 360 px wide', () => {
  test.use({ viewport: { width: 360, height: 740 } });

  for (const courseId of courseIds) {
    test(`${courseId} fits the screen`, async ({ page }) => {
      await open(page, 'en', courseId);
      const [scrollWidth, clientWidth] = await page.evaluate(() => [
        document.documentElement.scrollWidth,
        document.documentElement.clientWidth,
      ]);
      expect(scrollWidth).toBeLessThanOrEqual(clientWidth ?? 0);
      const box = await mapSvg(page).boundingBox();
      expect(box?.width).toBeLessThanOrEqual(360);
      expect(box?.height).toBeGreaterThan(100);
    });
  }
});
