import { isAxiosError } from 'axios';

export function isNetworkError(error: unknown): boolean {
  return isAxiosError(error) && !error.response;
}
