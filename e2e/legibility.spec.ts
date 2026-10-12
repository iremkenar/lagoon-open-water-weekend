import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, type Locator, type Page } from '@playwright/test';
import { setThemeCookie, type Theme } from './helpers';

const pages = [
  '',
  '/courses',
  '/schedule',
  '/start-lists',
  '/results',
  '/photo-credits',
  '/courses/1500m',
  '/courses/3km',
  '/courses/6km',
  '/courses/relay',
  '/courses/kids',
] as const;
const widths = [360, 800, 1280] as const;
const themes = ['light', 'dark'] as const;
const locales = ['en', 'tr'] as const;

interface TextBox {
  text: string;
  x: number;
  y: number;
  width: number;
  height: number;
  colour: string;
  fontSize: number;
  fontWeight: number;
}

interface Measured extends TextBox {
  brightest: number;
  textLuminance: number;
  ratio: number;
  required: number;
}

const reportDir = join(import.meta.dirname, '..', 'test-results', 'legibility');

export function requiredRatio(fontSize: number, fontWeight: number): number {
  const large = fontSize >= 24 || (fontSize >= 18.66 && fontWeight >= 700);
  return large ? 3 : 4.5;
}

async function textBoxes(region: Locator): Promise<TextBox[]> {
  return region.evaluate((root) => {
    const origin = root.getBoundingClientRect();
    const boxes: TextBox[] = [];
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const text = node.textContent?.trim() ?? '';
      const parent = node.parentElement;
      if (!text || !parent || parent.closest('[aria-hidden="true"]')) continue;
      const style = getComputedStyle(parent);
      if (style.visibility === 'hidden' || style.display === 'none') continue;
      const range = document.createRange();
      range.selectNodeContents(node);
      for (const rect of range.getClientRects()) {
        if (rect.width < 2 || rect.height < 2) continue;
        boxes.push({
          text,
          x: rect.left - origin.left,
          y: rect.top - origin.top,
          width: rect.width,
          height: rect.height,
          colour: style.color,
          fontSize: Number.parseFloat(style.fontSize),
          fontWeight: Number(style.fontWeight),
        });
      }
    }
    return boxes;
  });
}

async function measure(page: Page, region: Locator): Promise<Measured[]> {
  await region.scrollIntoViewIfNeeded();
  await region.evaluate(async (element) => {
    const loaded = [...element.querySelectorAll('img')].map((image) =>
      Promise.race([image.decode(), new Promise((resolve) => setTimeout(resolve, 5000))]).catch(
        () => undefined,
      ),
    );
    await Promise.all(loaded);
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  });
  await page.waitForFunction(() =>
    [...document.querySelectorAll('[data-slot="background"] img')].every(
      (img) => (img as HTMLImageElement).complete && (img as HTMLImageElement).naturalWidth > 0,
    ),
  );
  const boxes = await textBoxes(region);
  expect(boxes.length).toBeGreaterThan(0);
  const style = await page.addStyleTag({
    content:
      '* { color: transparent !important; text-decoration-color: transparent !important; text-shadow: none !important; }',
  });
  const picture = (await region.screenshot()).toString('base64');
  await style.evaluate((el) => (el as Element).remove());
  return page.evaluate(
    async ({ picture, boxes }) => {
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
      const channel = (value: number) => {
        const scaled = value / 255;
        return scaled <= 0.03928 ? scaled / 12.92 : ((scaled + 0.055) / 1.055) ** 2.4;
      };
      const luminance = (r: number, g: number, b: number) =>
        0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
      const scale = image.width / (canvas.width || 1);
      return boxes.map((box) => {
        const x = Math.max(0, Math.floor(box.x * scale));
        const y = Math.max(0, Math.floor(box.y * scale));
        const width = Math.max(1, Math.min(canvas.width - x, Math.ceil(box.width * scale)));
        const height = Math.max(1, Math.min(canvas.height - y, Math.ceil(box.height * scale)));
        const { data } = context.getImageData(x, y, width, height);
        const values: number[] = [];
        for (let i = 0; i < data.length; i += 4) {
          values.push(luminance(data[i] as number, data[i + 1] as number, data[i + 2] as number));
        }
        values.sort((a, b) => a - b);
        const brightest = values[
          Math.min(values.length - 1, Math.floor(values.length * 0.95))
        ] as number;
        const [r, g, b] = (box.colour.match(/\d+(\.\d+)?/g) ?? []).map(Number) as [
          number,
          number,
          number,
        ];
        const textLuminance = luminance(r, g, b);
        const ratio =
          (Math.max(textLuminance, brightest) + 0.05) / (Math.min(textLuminance, brightest) + 0.05);
        const large = box.fontSize >= 24 || (box.fontSize >= 18.66 && box.fontWeight >= 700);
        return { ...box, brightest, textLuminance, ratio, required: large ? 3 : 4.5 };
      });
    },
    { picture, boxes },
  );
}

function record(name: string, rows: Measured[]) {
  mkdirSync(reportDir, { recursive: true });
  writeFileSync(join(reportDir, `${name.replace(/[^\w.-]+/g, '_')}.json`), JSON.stringify(rows));
}

for (const locale of locales) {
  for (const theme of themes) {
    for (const width of widths) {
      for (const path of pages) {
        test(`the text over the photos on /${locale}${path} is legible at ${width} px in the ${theme} theme`, async ({
          page,
          context,
          baseURL,
        }) => {
          await setThemeCookie(context, theme as Theme, baseURL ?? '');
          await page.setViewportSize({ width, height: 800 });
          await page.goto(`/${locale}${path}`);
          await expect(page.getByRole('heading', { level: 1 })).toBeVisible();

          const banner = page
            .locator('main div[data-slot="background"]')
            .locator('xpath=ancestor::div[1]');
          const footer = page.getByRole('contentinfo');
          const measured = [
            ...(await measure(page, banner)).map((row) => ({ ...row, region: 'banner' })),
            ...(await measure(page, footer)).map((row) => ({ ...row, region: 'footer' })),
          ];
          record(
            `${locale}-${theme}-${width}-${path || 'home'}`,
            measured as unknown as Measured[],
          );

          for (const row of measured) {
            expect(
              row.ratio,
              `${row.region} "${row.text}" (${row.fontSize}px, weight ${row.fontWeight}) needs ${row.required}:1`,
            ).toBeGreaterThanOrEqual(row.required);
            expect(row.required).toBe(requiredRatio(row.fontSize, row.fontWeight));
          }
        });
      }
    }
  }
}

test('the measurement can fail: without a scrim the text over the home photo is not legible enough', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/en');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await page.addStyleTag({ content: ':root { --lg-scrim-opacity: 0 !important; }' });
  const banner = page.locator('main div[data-slot="background"]').locator('xpath=ancestor::div[1]');
  const rows = await measure(page, banner);
  expect(rows.some((row) => row.ratio < row.required)).toBe(true);
});
