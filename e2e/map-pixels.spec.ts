import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, type BrowserContext, type Page } from '@playwright/test';
import { setThemeCookie, type Theme } from './helpers';

const courseIds = ['1500m', '3km', '6km', 'relay', 'kids'] as const;
const themes = ['light', 'dark'] as const;
const widths = [360, 1280] as const;
const reportDir = join(import.meta.dirname, '..', 'test-results', 'map-pixels');

test.use({ deviceScaleFactor: 2 });

interface Measured {
  routeSamples: number;
  routeMinContrast: number;
  worstAt: [number, number];
  routeCentreMinLuminance: number;
  outlineToLine: number;
  pixelOutlineToLine: number;
  markerRays: number;
  markerMinContrast: number;
  markerFillMinLuminance: number;
  photoMeanLuminance: number;
}

async function measure(page: Page): Promise<Measured> {
  const svg = page.locator('main svg[role="img"]');
  await svg.scrollIntoViewIfNeeded();
  const frame = await svg.evaluate((el) => {
    const rect = el.getBoundingClientRect();
    return { left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom };
  });
  const clip = {
    x: Math.floor(frame.left),
    y: Math.floor(frame.top),
    width: Math.ceil(frame.right) - Math.floor(frame.left),
    height: Math.ceil(frame.bottom) - Math.floor(frame.top),
  };
  const picture = (await page.screenshot({ clip })).toString('base64');
  return page.evaluate(
    async ({ picture, clip }) => {
      const svgElement = document.querySelector('main svg[role="img"]') as SVGSVGElement;
      const box = { left: clip.x, top: clip.y };
      const dpr = window.devicePixelRatio;
      const image = new Image();
      image.src = `data:image/png;base64,${picture}`;
      await image.decode();
      const canvas = document.createElement('canvas');
      canvas.width = image.width;
      canvas.height = image.height;
      const context = canvas.getContext('2d', {
        willReadFrequently: true,
      }) as CanvasRenderingContext2D;
      context.drawImage(image, 0, 0);

      const channel = (v: number) => {
        const s = v / 255;
        return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
      };
      const luminance = (r: number, g: number, b: number) =>
        0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
      const lumAt = (px: number, py: number) => {
        const [r, g, b] = context.getImageData(Math.round(px), Math.round(py), 1, 1).data;
        return (
          0.2126 * channel(r as number) +
          0.7152 * channel(g as number) +
          0.0722 * channel(b as number)
        );
      };
      const ratio = (a: number, b: number) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);

      const ctm = svgElement.getScreenCTM() as DOMMatrix;
      const scale = ctm.a;
      const toPixel = (x: number, y: number) => ({
        x: (ctm.e - box.left + x * ctm.a) * dpr,
        y: (ctm.f - box.top + y * ctm.d) * dpr,
      });

      const route = svgElement.querySelector('path[data-line="swimRoute"]') as SVGPathElement;
      const outline = svgElement.querySelector('path[data-outline="swimRoute"]') as SVGPathElement;
      const lineWidth = Number(route.getAttribute('stroke-width'));
      const outlineWidth = Number(outline.getAttribute('stroke-width'));
      const vertices = (route.getAttribute('d') ?? '')
        .match(/-?\d+(?:\.\d+)?/g)!
        .map(Number)
        .reduce<Array<[number, number]>>((acc, value, index, all) => {
          if (index % 2 === 0) acc.push([value, all[index + 1] as number]);
          return acc;
        }, []);

      const others = [...svgElement.querySelectorAll('path[data-line]')]
        .filter((path) => path !== route)
        .flatMap((path) => {
          const p = path as SVGPathElement;
          const points: Array<[number, number]> = [];
          for (let length = 0; length <= p.getTotalLength(); length += 2) {
            const at = p.getPointAtLength(length);
            points.push([at.x, at.y]);
          }
          return points;
        });
      const whole = context.getImageData(0, 0, canvas.width, canvas.height).data;
      let luminanceSum = 0;
      for (let i = 0; i < whole.length; i += 64) {
        luminanceSum += luminance(
          whole[i] as number,
          whole[i + 1] as number,
          whole[i + 2] as number,
        );
      }
      const photoMeanLuminance = luminanceSum / (whole.length / 64);
      const total = route.getTotalLength();
      const pixelRatios: number[] = [];
      let routeSamples = 0;
      let routeMinContrast = Infinity;
      let worstAt: [number, number] = [0, 0];
      let routeCentreMinLuminance = Infinity;
      for (let length = 3; length < total - 3; length += 3 / scale) {
        const at = route.getPointAtLength(length);
        if (vertices.some(([vx, vy]) => Math.hypot(vx - at.x, vy - at.y) < 13)) continue;
        if (others.some(([ox, oy]) => Math.hypot(ox - at.x, oy - at.y) < outlineWidth * 1.2))
          continue;
        const before = route.getPointAtLength(length - 1);
        const after = route.getPointAtLength(length + 1);
        const tangent = Math.hypot(after.x - before.x, after.y - before.y) || 1;
        const nx = -(after.y - before.y) / tangent;
        const ny = (after.x - before.x) / tangent;
        const centre = toPixel(at.x, at.y);
        const centreLuminance = lumAt(centre.x, centre.y);
        routeCentreMinLuminance = Math.min(routeCentreMinLuminance, centreLuminance);
        const runs: number[] = [];
        let widest = Infinity;
        for (const sign of [-1, 1]) {
          let best = 1;
          for (let offset = lineWidth / 2 + 0.3; offset <= outlineWidth / 2 + 0.3; offset += 0.2) {
            const side = toPixel(at.x + sign * nx * offset, at.y + sign * ny * offset);
            best = Math.max(best, ratio(centreLuminance, lumAt(side.x, side.y)));
          }
          if (best < routeMinContrast) worstAt = [Math.round(at.x), Math.round(at.y)];
          routeMinContrast = Math.min(routeMinContrast, best);

          let step = 0;
          while (
            step < 20 &&
            lumAt(
              centre.x + sign * nx * ctm.a * dpr * step * 0.25,
              centre.y + sign * ny * ctm.d * dpr * step * 0.25,
            ) >
              0.5 * centreLuminance
          )
            step += 1;
          const whiteHalf = step * 0.25 * ctm.a * dpr;
          let start = 0;
          while (
            start < 10 &&
            lumAt(
              centre.x + sign * nx * (whiteHalf + start * 0.25),
              centre.y + sign * ny * (whiteHalf + start * 0.25),
            ) >= 0.035
          )
            start += 1;
          let dark = 0;
          while (
            start < 10 &&
            dark < 60 &&
            lumAt(
              centre.x + sign * nx * (whiteHalf + (start + dark) * 0.25),
              centre.y + sign * ny * (whiteHalf + (start + dark) * 0.25),
            ) < 0.035
          )
            dark += 1;
          runs.push(whiteHalf, start * 0.25 + dark * 0.25);
          widest = Math.min(widest, whiteHalf);
        }
        const whiteWidth = runs[0]! + runs[2]!;
        const outlineTotal = whiteWidth + runs[1]! + runs[3]!;
        if (whiteWidth > 0) pixelRatios.push(outlineTotal / whiteWidth);
        routeSamples += 1;
      }

      let markerRays = 0;
      let markerMinContrast = Infinity;
      let markerFillMinLuminance = Infinity;
      for (const marker of svgElement.querySelectorAll('[data-point] [data-shape]')) {
        if (marker.getAttribute('data-shape') === 'zone') continue;
        const target =
          marker.getAttribute('data-shape') === 'flag'
            ? (marker.querySelector('polygon') as Element)
            : marker;
        const rect = target.getBoundingClientRect();
        const cx = (rect.left + rect.width / 2 - box.left) * dpr;
        const cy = (rect.top + rect.height / 2 - box.top) * dpr;
        const fill = lumAt(cx, cy);
        markerFillMinLuminance = Math.min(markerFillMinLuminance, fill);
        for (let angle = 0; angle < 360; angle += 45) {
          const dx = Math.cos((angle * Math.PI) / 180);
          const dy = Math.sin((angle * Math.PI) / 180);
          let distance = 0;
          while (
            distance < 40 * dpr &&
            ratio(fill, lumAt(cx + dx * distance, cy + dy * distance)) < 1.5
          ) {
            distance += 0.5;
          }
          let best = 1;
          for (let beyond = 0.5; beyond <= 12 * dpr; beyond += 0.5) {
            best = Math.max(
              best,
              ratio(fill, lumAt(cx + dx * (distance + beyond), cy + dy * (distance + beyond))),
            );
          }
          markerMinContrast = Math.min(markerMinContrast, best);
          markerRays += 1;
        }
      }

      return {
        routeSamples,
        routeMinContrast,
        worstAt,
        routeCentreMinLuminance,
        outlineToLine: outlineWidth / lineWidth,
        pixelOutlineToLine: pixelRatios.sort((a, b) => a - b)[
          Math.floor(pixelRatios.length / 2)
        ] as number,
        markerRays,
        markerMinContrast,
        markerFillMinLuminance,
        photoMeanLuminance,
      };
    },
    { picture, clip },
  );
}

const minimumPhotoLuminance = 0.04;

function failedChecks(result: Measured): string[] {
  const checks: Record<string, boolean> = {
    photoMeanLuminance: result.photoMeanLuminance > minimumPhotoLuminance,
    routeSamples: result.routeSamples > 20,
    routeCentreMinLuminance: result.routeCentreMinLuminance > 0.6,
    routeMinContrast: result.routeMinContrast >= 3,
    outlineToLine: result.outlineToLine >= 1.5,
    pixelOutlineToLine: result.pixelOutlineToLine >= 1.5,
    markerRays: result.markerRays > 10,
    markerFillMinLuminance: result.markerFillMinLuminance > 0.6,
    markerMinContrast: result.markerMinContrast >= 3,
  };
  return Object.entries(checks)
    .filter(([, passed]) => !passed)
    .map(([name]) => name);
}

async function openCourse(
  page: Page,
  context: BrowserContext,
  baseURL: string | undefined,
  { theme, width, courseId }: { theme: Theme; width: number; courseId: string },
): Promise<void> {
  await setThemeCookie(context, theme, baseURL ?? '');
  await page.setViewportSize({ width, height: 800 });
  const backdrop = page.waitForResponse((response) =>
    response.url().endsWith('/images/map-backdrop.webp'),
  );
  await page.goto(`/en/courses/${courseId}`);
  expect((await backdrop).status()).toBe(200);
  await expect(page.locator('main svg[role="img"]')).toBeVisible();
  await page.waitForFunction(() => {
    const image = document.querySelector('main svg[role="img"] image') as SVGImageElement | null;
    return image !== null && getComputedStyle(image).display !== 'none';
  });
}

async function measureOncePhotoHasPainted(page: Page): Promise<Measured> {
  let result = await measure(page);
  await expect
    .poll(
      async () => {
        result = await measure(page);
        return result.photoMeanLuminance;
      },
      { timeout: 10_000, message: 'the backdrop photo has not painted' },
    )
    .toBeGreaterThan(minimumPhotoLuminance);
  return result;
}

for (const theme of themes) {
  for (const width of widths) {
    for (const courseId of courseIds) {
      test(`the white route and markers of ${courseId} keep a dark outline at ${width} px in the ${theme} theme`, async ({
        page,
        context,
        baseURL,
      }) => {
        await openCourse(page, context, baseURL, { theme, width, courseId });

        const result = await measureOncePhotoHasPainted(page);
        mkdirSync(reportDir, { recursive: true });
        writeFileSync(
          join(reportDir, `${theme}-${width}-${courseId}.json`),
          JSON.stringify(result),
        );

        expect(failedChecks(result)).toEqual([]);
      });
    }
  }
}

test.describe('negative controls: the measurement must fail when the map is broken', () => {
  const setup = { theme: 'light', width: 1280, courseId: '3km' } as const;

  test('fails with the backdrop photo hidden in the dark theme', async ({
    page,
    context,
    baseURL,
  }) => {
    await openCourse(page, context, baseURL, { ...setup, theme: 'dark' });
    await page.locator('main svg[role="img"] image').evaluate((image) => {
      (image as SVGImageElement).style.display = 'none';
    });
    expect(failedChecks(await measure(page))).toContain('photoMeanLuminance');
  });

  test('fails with the dark outline removed from the route', async ({ page, context, baseURL }) => {
    await openCourse(page, context, baseURL, setup);
    await measureOncePhotoHasPainted(page);
    await page.locator('main svg[role="img"] path[data-outline]').evaluateAll((outlines) => {
      for (const outline of outlines) (outline as SVGPathElement).style.display = 'none';
    });
    const failures = failedChecks(await measure(page));
    expect(failures.length).toBeGreaterThan(0);
    expect(failures).toContain('pixelOutlineToLine');
  });
});
