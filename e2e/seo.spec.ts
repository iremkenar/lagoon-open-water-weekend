import { expect, test, type Page } from '@playwright/test';

const site = 'https://lagoon.example';
const siteName = 'Lagoon Open Water Weekend';

const titles = [
  ['/en', siteName],
  ['/tr', siteName],
  ['/en/schedule', `Schedule | ${siteName}`],
  ['/tr/schedule', `Program | ${siteName}`],
  ['/en/courses', `Courses | ${siteName}`],
  ['/tr/courses', `Parkurlar | ${siteName}`],
  ['/en/courses/3km', `3 km swim | ${siteName}`],
  ['/tr/courses/3km', `3 km yüzme | ${siteName}`],
  ['/en/courses/nope', `Page not found | ${siteName}`],
  ['/tr/courses/nope', `Sayfa bulunamadı | ${siteName}`],
] as const;

for (const [path, title] of titles) {
  test(`${path} has the title "${title}"`, async ({ page }) => {
    await page.goto(path);
    await expect(page).toHaveTitle(title);
  });
}

test('the not-found page has exactly one title', async ({ page }) => {
  await page.goto('/en/courses/nope');
  await expect(page.locator('head title')).toHaveCount(1);
});

test.describe('one robots tag per page while indexing is off', () => {
  const pages = [
    ['a course page', '/en/courses/3km', 200, 'noindex, nofollow'],
    ['an unknown course', '/en/courses/nope', 404, 'noindex'],
    ['an unknown page under a language', '/en/zzz', 404, 'noindex'],
    ['a path with a dot, outside the proxy', '/foo.bar', 404, 'noindex'],
    ['an unknown language, after the redirect', '/xx', 404, 'noindex'],
  ] as const;

  for (const [name, path, status, content] of pages) {
    test(`${name} answers ${status} with a single robots tag: ${content}`, async ({ page }) => {
      const response = await page.goto(path);
      expect(response?.status()).toBe(status);
      const tags = page.locator('meta[name="robots"]');
      await expect(tags).toHaveCount(1);
      await expect(tags).toHaveAttribute('content', content);
    });
  }
});

async function metaContent(page: Page, selector: string): Promise<string | null> {
  return page.locator(selector).first().getAttribute('content');
}

test.describe('on a course page', () => {
  test('has a canonical address and language alternates built from SITE_URL', async ({ page }) => {
    await page.goto('/tr/courses/3km');
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      'href',
      `${site}/tr/courses/3km`,
    );
    const alternates = await page
      .locator('link[rel="alternate"][hreflang]')
      .evaluateAll((links) =>
        links.map((link) => [link.getAttribute('hreflang'), link.getAttribute('href')]),
      );
    expect(Object.fromEntries(alternates)).toEqual({
      tr: `${site}/tr/courses/3km`,
      en: `${site}/en/courses/3km`,
      'x-default': `${site}/en/courses/3km`,
    });
  });

  test('is shared as text only, with no image', async ({ page }) => {
    await page.goto('/en/courses/3km');
    expect(await metaContent(page, 'meta[property="og:title"]')).toBe('3 km swim');
    expect(await metaContent(page, 'meta[property="og:site_name"]')).toBe(siteName);
    expect(await metaContent(page, 'meta[property="og:url"]')).toBe(`${site}/en/courses/3km`);
    expect(await metaContent(page, 'meta[property="og:locale"]')).toBe('en_GB');
    expect(await metaContent(page, 'meta[property="og:description"]')).toContain('open water');
    await expect(page.locator('meta[property="og:image"]')).toHaveCount(0);
    await expect(page.locator('meta[name="twitter:image"]')).toHaveCount(0);
  });

  test('asks search engines to stay away while indexing is off', async ({ page }) => {
    await page.goto('/en/courses/3km');
    expect(await metaContent(page, 'meta[name="robots"]')).toBe('noindex, nofollow');
  });
});

test('every page has a canonical address from SITE_URL', async ({ page }) => {
  for (const path of ['/en', '/tr', '/en/schedule', '/tr/courses']) {
    await page.goto(path);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', `${site}${path}`);
  }
});

async function jsonLdScripts(page: Page, path: string): Promise<string[]> {
  const response = await page.request.get(path);
  const html = await response.text();
  return [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(
    (match) => match[1] ?? '',
  );
}

test.describe('structured data', () => {
  test('describes the weekend on the home page, with every course as a sub-event', async ({
    page,
  }) => {
    const scripts = await jsonLdScripts(page, '/en');
    expect(scripts).toHaveLength(1);
    const data = JSON.parse(scripts[0] ?? '');
    expect(data['@type']).toBe('SportsEvent');
    expect(data.name).toBe(siteName);
    expect(data.startDate).toBe('2027-05-28');
    expect(data.endDate).toBe('2027-05-30');
    expect(data.subEvent).toHaveLength(5);
    expect(data.url).toBe(`${site}/en`);
  });

  test('describes a course and its breadcrumb trail, in the page language', async ({ page }) => {
    const scripts = await jsonLdScripts(page, '/tr/courses/6km');
    const [course, trail] = scripts.map((script) => JSON.parse(script));
    expect(course).toMatchObject({
      '@type': 'SportsEvent',
      name: '6 km yüzme',
      startDate: '2027-05-30T08:00:00+03:00',
      inLanguage: 'tr',
      location: { name: 'Kelebekler Vadisi' },
      superEvent: { name: siteName, url: `${site}/tr` },
    });
    expect(trail['@type']).toBe('BreadcrumbList');
    expect(trail.itemListElement.map((item: { name: string }) => item.name)).toEqual([
      'Ana sayfa',
      'Parkurlar',
      '6 km yüzme',
    ]);
  });

  test('gives the schedule and the course list a breadcrumb trail', async ({ page }) => {
    for (const path of ['/en/schedule', '/en/courses']) {
      const scripts = await jsonLdScripts(page, path);
      expect(scripts).toHaveLength(1);
      expect(JSON.parse(scripts[0] ?? '')['@type']).toBe('BreadcrumbList');
    }
  });

  test('never lets a < reach the script text, so nothing can close the script early', async ({
    page,
  }) => {
    for (const path of ['/en', '/tr/courses/3km', '/en/schedule']) {
      for (const script of await jsonLdScripts(page, path)) {
        expect(script).not.toContain('<');
      }
    }
  });
});

test.describe('robots.txt', () => {
  test('disallows everything and names no sitemap while indexing is off', async ({ request }) => {
    const response = await request.get('/robots.txt');
    expect(response.status()).toBe(200);
    expect(response.headers()['content-type']).toContain('text/plain');
    const body = await response.text();
    expect(body).toMatch(/User-Agent: \*/i);
    expect(body).toMatch(/^Disallow: \/$/m);
    expect(body).not.toMatch(/^Allow:/m);
    expect(body).not.toMatch(/Sitemap:/i);
  });
});

test.describe('sitemap.xml', () => {
  test('lists both languages of every page and course, built from SITE_URL', async ({
    request,
  }) => {
    const response = await request.get('/sitemap.xml');
    expect(response.status()).toBe(200);
    expect(response.headers()['content-type']).toContain('xml');
    const body = await response.text();
    const locations = [...body.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
    expect(locations).toHaveLength((6 + 5) * 2);
    for (const location of locations) expect(location).toMatch(new RegExp(`^${site}/(tr|en)`));
    for (const path of [
      '',
      '/schedule',
      '/courses',
      '/start-lists',
      '/results',
      '/photo-credits',
      '/courses/1500m',
      '/courses/3km',
      '/courses/6km',
      '/courses/relay',
      '/courses/kids',
    ]) {
      expect(locations).toContain(`${site}/tr${path}`);
      expect(locations).toContain(`${site}/en${path}`);
    }
  });

  test('says where the other language of each page is', async ({ request }) => {
    const body = await (await request.get('/sitemap.xml')).text();
    expect(body).toContain(
      `<xhtml:link rel="alternate" hreflang="tr" href="${site}/tr/courses/3km"`,
    );
    expect(body).toContain(
      `<xhtml:link rel="alternate" hreflang="en" href="${site}/en/courses/3km"`,
    );
  });
});

test.describe('language alternates', () => {
  for (const path of ['/en', '/tr', '/en/courses/3km']) {
    test(`${path} sends no alternate Link header, so the page metadata is the only source`, async ({
      request,
    }) => {
      const response = await request.get(path);
      expect(response.headers()['link'] ?? '').not.toContain('rel="alternate"');
    });
  }
});
