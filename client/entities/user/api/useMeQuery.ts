import { useQuery } from '@tanstack/react-query';
import { getMe } from './users';

export const meQueryKey = ['me'] as const;

export function useMeQuery() {
  return useQuery({
    queryKey: meQueryKey,
    queryFn: getMe,
    retry: false,
  });
}
