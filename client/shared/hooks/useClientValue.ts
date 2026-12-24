import { useSyncExternalStore } from 'react';

function subscribeNever(): () => void {
  return () => undefined;
}

export function useClientValue<T extends string | number | boolean>(
  readValue: () => T,
  serverValue: T
): T {
  return useSyncExternalStore(subscribeNever, readValue, () => serverValue);
}
