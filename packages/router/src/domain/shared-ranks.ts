export function sharedRanks(sortedValues: number[]): number[] {
  const ranks: number[] = [];
  sortedValues.forEach((value, index) => {
    const tiedWithPrevious = index > 0 && value === sortedValues[index - 1];
    ranks.push(tiedWithPrevious ? (ranks[index - 1] as number) : index + 1);
  });
  return ranks;
}
