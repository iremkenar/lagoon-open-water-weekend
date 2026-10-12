import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import { setThemeCookie, type Theme } from './helpers';

const courseIds = ['1500m', '3km', '6km', 'relay', 'kids'] as const;
const themes = ['light', 'dark'] as const;
const widths = [360, 1280] as const;
const reportDir = join(import.meta.dirname, '..', 'test-results', 'map-pixels');

test.use({ deviceScaleFactor: 2 });

interface Measured {
  routeSamples: number;
  routeMinContrast: number;
  routeCentreMinLuminance: number;
  outlineToLine: number;
  markerRays: number;
  markerMinContrast: number;
}

async function measure(page: Page): Promise<Measured> {
  const svg = page.locator('main svg[role="img"]');
  const picture = (await svg.screenshot()).toString('base64');
  return page.evaluate(async (picture) => {
    const svgElement = document.querySelector('main svg[role="img"]') as SVGSVGElement;
    const box = svgElement.getBoundingClientRect();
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
    const total = route.getTotalLength();
    const sideOffset = lineWidth / 2 + (outlineWidth - lineWidth) / 4;
    let routeSamples = 0;
    let routeMinContrast = Infinity;
    let routeCentreMinLuminance = Infinity;
    for (let length = 3; length < total - 3; length += 3 / scale) {
      const at = route.getPointAtLength(length);
      if (vertices.some(([vx, vy]) => Math.hypot(vx - at.x, vy - at.y) < outlineWidth * 1.2))
        continue;
      const before = route.getPointAtLength(length - 1);
      const after = route.getPointAtLength(length + 1);
      const tangent = Math.hypot(after.x - before.x, after.y - before.y) || 1;
      const nx = -(after.y - before.y) / tangent;
      const ny = (after.x - before.x) / tangent;
      const centre = toPixel(at.x, at.y);
      const centreLuminance = lumAt(centre.x, centre.y);
      routeCentreMinLuminance = Math.min(routeCentreMinLuminance, centreLuminance);
      for (const sign of [-1, 1]) {
        const side = toPixel(at.x + sign * nx * sideOffset, at.y + sign * ny * sideOffset);
        routeMinContrast = Math.min(
          routeMinContrast,
          ratio(centreLuminance, lumAt(side.x, side.y)),
        );
      }
      routeSamples += 1;
    }

    let markerRays = 0;
    let markerMinContrast = Infinity;
    for (const marker of svgElement.querySelectorAll('[data-point] [data-shape]')) {
      if (marker.getAttribute('data-shape') === 'zone') continue;
      const rect = marker.getBoundingClientRect();
      const cx = (rect.left + rect.width / 2 - box.left) * dpr;
      const cy = (rect.top + rect.height / 2 - box.top) * dpr;
      const fill = lumAt(cx, cy);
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
      routeCentreMinLuminance,
      outlineToLine: outlineWidth / lineWidth,
      markerRays,
      markerMinContrast,
    };
  }, picture);
}

for (const theme of themes) {
  for (const width of widths) {
    for (const courseId of courseIds) {
      test(`the white route and markers of ${courseId} keep a dark outline at ${width} px in the ${theme} theme`, async ({
        page,
        context,
        baseURL,
      }) => {
        await setThemeCookie(context, theme as Theme, baseURL ?? '');
        await page.setViewportSize({ width, height: 800 });
        await page.goto(`/en/courses/${courseId}`);
        const svg = page.locator('main svg[role="img"]');
        await expect(svg).toBeVisible();
        await page.waitForFunction(() => {
          const image = document.querySelector(
            'main svg[role="img"] image',
          ) as SVGImageElement | null;
          return image !== null && getComputedStyle(image).display !== 'none';
        });
        await page.waitForTimeout(500);

        const result = await measure(page);
        mkdirSync(reportDir, { recursive: true });
        writeFileSync(
          join(reportDir, `${theme}-${width}-${courseId}.json`),
          JSON.stringify(result),
        );

        expect(result.routeSamples).toBeGreaterThan(20);
        expect(result.routeCentreMinLuminance).toBeGreaterThan(0.6);
        expect(result.routeMinContrast).toBeGreaterThanOrEqual(3);
        expect(result.outlineToLine).toBeGreaterThanOrEqual(1.5);
        expect(result.markerRays).toBeGreaterThan(10);
        expect(result.markerMinContrast).toBeGreaterThanOrEqual(3);
      });
    }
  }
}
