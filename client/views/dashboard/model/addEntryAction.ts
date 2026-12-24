import { ACTION_QUERY_PARAM, ADD_ENTRY_ACTION } from './constants';

export function hasAddEntryAction(search: string): boolean {
  return new URLSearchParams(search).get(ACTION_QUERY_PARAM) === ADD_ENTRY_ACTION;
}

export function withoutAction(search: string): string {
  const params = new URLSearchParams(search);
  params.delete(ACTION_QUERY_PARAM);
  const rest = params.toString();
  return rest ? `?${rest}` : '';
}
