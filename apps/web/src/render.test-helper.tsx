import type { ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

export async function markupOf(element: Promise<ReactElement> | ReactElement): Promise<string> {
  return renderToStaticMarkup(await element);
}

export function documentOf(markup: string): Document {
  return new DOMParser().parseFromString(`<body>${markup}</body>`, 'text/html');
}
