import { isAxiosError } from 'axios';
import {
  HTTP_ERROR_PREFIX,
  NETWORK_ERROR_LABEL,
  REQUEST_SETUP_ERROR_LABEL,
} from './constants';

// TEMPORARY diagnostic detail — no devtools access on the reporting device
// (iOS Safari), so surface the real failure as the toast's description
// instead of guessing. Remove once the iOS auth issue is confirmed fixed.
export function debugDetail(err: unknown): string {
  if (isAxiosError(err)) {
    if (err.response) {
      return `${HTTP_ERROR_PREFIX} ${err.response.status}: ${JSON.stringify(err.response.data)}`;
    }
    if (err.request) {
      return `${NETWORK_ERROR_LABEL}: ${err.message}`;
    }
    return `${REQUEST_SETUP_ERROR_LABEL}: ${err.message}`;
  }
  return err instanceof Error ? err.message : String(err);
}

// A request that never got a response at all (offline, CORS block, DNS
// failure, timeout) is a distinct, more actionable case for the user than a
// server-returned error (wrong password, duplicate email) — worth its own
// message instead of collapsing both into one generic "couldn't log in".
export function isNetworkError(err: unknown): boolean {
  return isAxiosError(err) && !err.response;
}
