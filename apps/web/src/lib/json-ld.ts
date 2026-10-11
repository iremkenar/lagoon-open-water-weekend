export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data)
    .replace(/</g, '\\u003c')
    .split(' ')
    .join('\\u2028')
    .split(' ')
    .join('\\u2029');
}
