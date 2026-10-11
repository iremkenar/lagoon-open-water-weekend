import { describe, expect, it } from 'vitest';
import { serializeJsonLd } from './json-ld';

describe('serializeJsonLd', () => {
  it('writes plain JSON that parses back to the same data', () => {
    const data = { '@type': 'SportsEvent', name: 'Swim', n: 3, list: [1, 'two'] };
    expect(JSON.parse(serializeJsonLd(data))).toEqual(data);
  });

  it('escapes every < as \\u003c, so text can never close the script element', () => {
    const output = serializeJsonLd({ name: '</script><script>alert(1)</script>' });
    expect(output).not.toContain('<');
    expect(output).toContain('\\u003c/script>');
    expect(output).toContain('\\u003cscript>');
  });

  it('keeps the text intact after parsing', () => {
    const name = '</script><!-- <b>bold</b> -->';
    expect(JSON.parse(serializeJsonLd({ name })).name).toBe(name);
  });

  it('escapes < in keys and nested values too', () => {
    const output = serializeJsonLd({ '<key>': { inner: ['<x>'] } });
    expect(output).not.toContain('<');
  });

  it('escapes the line and paragraph separators that break script text', () => {
    const output = serializeJsonLd({ name: 'a\u2028b\u2029c' });
    expect(output.includes('\u2028') || output.includes('\u2029')).toBe(false);
    expect(JSON.parse(output).name).toBe('a\u2028b\u2029c');
  });

  it('leaves Turkish letters readable', () => {
    expect(serializeJsonLd({ name: 'Ölüdeniz' })).toContain('Ölüdeniz');
  });
});
