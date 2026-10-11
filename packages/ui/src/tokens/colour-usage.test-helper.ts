const defaultPalette =
  'white|black|slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose';
const colourUtilities =
  'bg|text|border|ring|outline|fill|stroke|from|via|to|divide|decoration|caret|accent|shadow|placeholder';

const rawColourValue = /#[0-9a-f]{3}(?:[0-9a-f]{3})?\b|\brgba?\(|\bhsla?\(/i;
const defaultPaletteClass = new RegExp(
  `(?<![\\w-])(?:[\\w-]+:)*(?:${colourUtilities})-(?:${defaultPalette})(?:-\\d{2,3})?(?![\\w-])`,
);
const arbitraryColour =
  /-\[[^\]]*(?:#[0-9a-f]{3}|rgba?\(|hsla?\(|oklch\(|oklab\(|\blab\(|\blch\(|\bhwb\(|\bcolor\()/i;

export function colourViolations(source: string): string[] {
  const problems: string[] = [];
  if (rawColourValue.test(source)) problems.push('raw colour value');
  if (defaultPaletteClass.test(source)) problems.push('default Tailwind palette class');
  if (arbitraryColour.test(source) || /-\[color:/.test(source)) {
    problems.push('arbitrary colour value');
  }
  return [...new Set(problems)];
}

const yellowFillAsText = new RegExp(
  '(?<![\\w-])(?:[\\w-]+:)*(?:text|fill|stroke|decoration)-' +
    '(?:accent(?!-on-dark)(?![\\w-])|\\[(?:color:)?(?:var\\()?--(?:lg-)?color-accent\\)?\\]|\\((?:color:)?--(?:lg-)?color-accent\\))',
);

interface OpenTag {
  name: string;
  dark: boolean;
}

function tagEnd(source: string, from: number): number {
  let quote: string | null = null;
  let braces = 0;
  for (let i = from; i < source.length; i += 1) {
    const char = source[i];
    if (quote) {
      if (char === quote) quote = null;
    } else if (char === '"' || char === "'" || char === '`') {
      quote = char;
    } else if (char === '{') {
      braces += 1;
    } else if (char === '}') {
      braces -= 1;
    } else if (char === '>' && braces === 0) {
      return i;
    }
  }
  return source.length;
}

function yellowTextWithoutDarkWrapper(source: string): number {
  const stack: OpenTag[] = [];
  let violations = 0;
  const opening = /<(\/?)([A-Za-z][\w.]*)?/g;
  for (let match = opening.exec(source); match; match = opening.exec(source)) {
    const before = source[match.index - 1];
    if (before && /[\w$\]]/.test(before)) continue;
    const closing = match[1] === '/';
    const name = match[2] ?? '';
    if (closing) {
      const index = stack.map((t) => t.name).lastIndexOf(name);
      if (index !== -1) stack.length = index;
      continue;
    }
    if (!name) continue;
    const end = tagEnd(source, match.index + match[0].length);
    const attributes = source.slice(match.index, end);
    const dark = /(?<![\w:-])bg-surface-inverse(?![\w-])/.test(attributes);
    const yellow = /text-accent-on-dark/.test(attributes);
    if (yellow && !dark && !stack.some((t) => t.dark)) violations += 1;
    if (source[end - 1] !== '/') stack.push({ name, dark });
    opening.lastIndex = end;
  }
  return violations;
}

export function yellowViolations(source: string): string[] {
  const problems: string[] = [];
  if (yellowFillAsText.test(source)) {
    problems.push('yellow fill used as a text colour');
  }
  if (/(?<![\w-])color:\s*var\(--(?:lg-)?color-accent\)/.test(source)) {
    problems.push('yellow fill used as a CSS text colour');
  }
  if (yellowTextWithoutDarkWrapper(source) > 0) {
    problems.push('yellow text outside a dark surface element');
  }
  return problems;
}
