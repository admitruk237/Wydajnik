export function sumBy<Item>(items: Item[], pickValue: (item: Item) => number): number {
  return items.reduce((sum, item) => sum + pickValue(item), 0);
}
