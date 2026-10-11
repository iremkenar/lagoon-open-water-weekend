export function yellowViolations(source: string): string[] {
  const problems: string[] = [];
  if (/text-accent(?!-on-dark)/.test(source)) {
    problems.push('yellow fill used as a text colour');
  }
  if (/(?<![\w-])color:\s*var\(--(?:lg-)?color-accent\)/.test(source)) {
    problems.push('yellow fill used as a CSS text colour');
  }
  if (/text-accent-on-dark/.test(source) && !/bg-surface-inverse/.test(source)) {
    problems.push('yellow text without a dark surface in the same file');
  }
  return problems;
}
