import { readFileSync } from 'node:fs';
import { join } from 'node:path';

export interface CssBlock {
  atRules: string[];
  selector: string;
  declarations: Record<string, string>;
}

export const tokensCssPath = join(import.meta.dirname, '..', 'tokens.css');

export function readTokensCss(): string {
  return readFileSync(tokensCssPath, 'utf8');
}

export function readCss(name: string): string {
  return readFileSync(join(import.meta.dirname, '..', name), 'utf8');
}

function parseDeclarations(body: string): Record<string, string> {
  const declarations: Record<string, string> = {};
  for (const part of body.split(';')) {
    const colon = part.indexOf(':');
    if (colon === -1) continue;
    declarations[part.slice(0, colon).trim()] = part.slice(colon + 1).trim();
  }
  return declarations;
}

export function parseCssBlocks(css: string): CssBlock[] {
  const source = css
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/@(?:import|source|plugin|custom-variant)[^;{]*;/g, '');
  const blocks: CssBlock[] = [];

  function walk(text: string, atRules: string[]): void {
    let index = 0;
    while (index < text.length) {
      const open = text.indexOf('{', index);
      if (open === -1) return;
      const prelude = text.slice(index, open).trim();
      let depth = 1;
      let close = open + 1;
      while (depth > 0 && close < text.length) {
        if (text[close] === '{') depth += 1;
        if (text[close] === '}') depth -= 1;
        close += 1;
      }
      const body = text.slice(open + 1, close - 1);
      if (prelude.startsWith('@theme')) {
        blocks.push({ atRules, selector: prelude, declarations: parseDeclarations(body) });
      } else if (prelude.startsWith('@')) walk(body, [...atRules, prelude]);
      else blocks.push({ atRules, selector: prelude, declarations: parseDeclarations(body) });
      index = close;
    }
  }

  walk(source, []);
  return blocks;
}

export function findBlock(blocks: CssBlock[], selector: string, atRule?: string): CssBlock {
  const block = blocks.find(
    (b) =>
      b.selector.replace(/\s+/g, ' ') === selector &&
      (atRule === undefined ? b.atRules.length === 0 : b.atRules.includes(atRule)),
  );
  if (!block) throw new Error(`No block for ${selector}${atRule ? ` in ${atRule}` : ''}`);
  return block;
}
