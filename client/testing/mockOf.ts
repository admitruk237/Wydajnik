type DeepPartial<T> = T extends (...args: never[]) => unknown
  ? T
  : T extends object
    ? { [Key in keyof T]?: DeepPartial<T[Key]> }
    : T;

export function mockOf<T>(partial: NoInfer<DeepPartial<T>>): T {
  return partial as T;
}
