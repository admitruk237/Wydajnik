export function mockOf<Mocked>(implementation: Partial<Record<keyof Mocked, unknown>>): Mocked {
  return implementation as Mocked;
}
