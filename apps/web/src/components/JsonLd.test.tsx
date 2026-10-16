// @vitest-environment jsdom
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { JsonLd } from './JsonLd';

describe('JsonLd', () => {
  it('renders one application/ld+json script that parses back to the data and cannot be closed early', () => {
    const data = { '@type': 'SportsEvent', name: '</script><img src=x onerror=alert(1)>' };
    const markup = renderToStaticMarkup(<JsonLd data={data} />);
    const script = new DOMParser().parseFromString(markup, 'text/html').querySelector('script');
    expect(script?.getAttribute('type')).toBe('application/ld+json');
    expect(JSON.parse(script?.textContent ?? '')).toEqual(data);
    expect(markup.match(/<script/g)).toHaveLength(1);
    expect(markup.match(/<\/script>/g)).toHaveLength(1);
    expect(markup).toContain('\\u003c/script>');
    expect(markup).not.toContain('<img');
  });
});
