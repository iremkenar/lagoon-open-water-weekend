// @vitest-environment jsdom
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { JsonLd } from './JsonLd';

describe('JsonLd', () => {
  it('renders one application/ld+json script with the data', () => {
    const markup = renderToStaticMarkup(<JsonLd data={{ '@type': 'SportsEvent', name: 'Swim' }} />);
    const script = new DOMParser().parseFromString(markup, 'text/html').querySelector('script');
    expect(script?.getAttribute('type')).toBe('application/ld+json');
    expect(JSON.parse(script?.textContent ?? '')).toEqual({ '@type': 'SportsEvent', name: 'Swim' });
  });

  it('cannot be closed early by text in the data', () => {
    const markup = renderToStaticMarkup(
      <JsonLd data={{ name: '</script><img src=x onerror=alert(1)>' }} />,
    );
    expect(markup.match(/<script/g)).toHaveLength(1);
    expect(markup.match(/<\/script>/g)).toHaveLength(1);
    expect(markup).toContain('\\u003c/script>');
    expect(markup).not.toContain('<img');
  });

  it('keeps the text readable once parsed', () => {
    const name = '</script> & "quotes"';
    const markup = renderToStaticMarkup(<JsonLd data={{ name }} />);
    const script = new DOMParser().parseFromString(markup, 'text/html').querySelector('script');
    expect(JSON.parse(script?.textContent ?? '').name).toBe(name);
  });
});
