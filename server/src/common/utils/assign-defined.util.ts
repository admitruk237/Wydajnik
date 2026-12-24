export function assignDefined<Target extends object>(target: Target, changes: Partial<Target>): Target {
  const definedChanges = Object.fromEntries(Object.entries(changes).filter(([, value]) => value !== undefined));
  return Object.assign(target, definedChanges);
}
