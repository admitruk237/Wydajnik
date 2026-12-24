import type { Request, Response } from 'express';
import { mockOf } from '../../common/testing/mock-of';
import { OAUTH_STATE_COOKIE_NAME, OAUTH_STATE_COOKIE_PATH, OAuthStateCookieStore } from './oauth-state-cookie.store';

interface FakeResponse {
  cookie: jest.Mock;
  clearCookie: jest.Mock;
}

function buildRequest(cookies: Record<string, string>): { req: Request; res: FakeResponse } {
  const res: FakeResponse = { cookie: jest.fn(), clearCookie: jest.fn() };
  const req = mockOf<Request>({ cookies, res: mockOf<Response>({ cookie: res.cookie, clearCookie: res.clearCookie }) });
  return { req, res };
}

describe('OAuthStateCookieStore', () => {
  const store = new OAuthStateCookieStore(true);
  const meta = { authorizationURL: '', tokenURL: '', clientID: '' };

  it('issues a random state and keeps it in a short-lived httpOnly cookie', () => {
    const { req, res } = buildRequest({});
    const done = jest.fn();
    store.store(req, meta, done);
    const [, state] = done.mock.lastCall as [null, string];
    expect(state).toMatch(/^[0-9a-f]{48}$/);
    expect(res.cookie).toHaveBeenCalledWith(
      OAUTH_STATE_COOKIE_NAME,
      state,
      expect.objectContaining({ httpOnly: true, sameSite: 'lax', secure: true, path: OAUTH_STATE_COOKIE_PATH }),
    );
  });

  it('accepts the callback when the returned state matches the cookie and clears the cookie', () => {
    const { req, res } = buildRequest({ [OAUTH_STATE_COOKIE_NAME]: 'abc123' });
    const done = jest.fn();
    store.verify(req, 'abc123', meta, done);
    expect(done).toHaveBeenCalledWith(null, true, 'abc123');
    expect(res.clearCookie).toHaveBeenCalledWith(OAUTH_STATE_COOKIE_NAME, { path: OAUTH_STATE_COOKIE_PATH });
  });

  it('rejects a callback with a forged state', () => {
    const { req } = buildRequest({ [OAUTH_STATE_COOKIE_NAME]: 'abc123' });
    const done = jest.fn();
    store.verify(req, 'attacker', meta, done);
    expect(done).toHaveBeenCalledWith(null, false, { message: 'Invalid authorization request state.' });
  });

  it('rejects a callback that arrives without the state cookie', () => {
    const { req } = buildRequest({});
    const done = jest.fn();
    store.verify(req, 'abc123', meta, done);
    expect(done).toHaveBeenCalledWith(null, false, { message: 'Invalid authorization request state.' });
  });
});
