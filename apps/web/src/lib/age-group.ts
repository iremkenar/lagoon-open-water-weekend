export interface SexLabels {
  women: string;
  men: string;
}

export function formatAgeGroup(code: string, labels: SexLabels): string {
  const match = /^([WM]) (\S+)$/.exec(code);
  if (!match) throw new RangeError(`Unknown age group "${code}"`);
  const [, sex, band] = match;
  return `${sex === 'W' ? labels.women : labels.men} ${band}`;
}
