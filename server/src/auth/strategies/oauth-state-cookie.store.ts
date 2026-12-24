import { randomBytes } from 'crypto';
import type { Request } from 'express';
import type { Metadata, StateStore, StateStoreStoreCallback, StateStoreVerifyCallback } from 'passport-oauth2';
import { isSameSecret } from '../../common/utils/safe-equal.util';
import { readCookie } from '../utils/read-cookie.util';

export const OAUTH_STATE_COOKIE_NAME = 'oauthState';
export const OAUTH_STATE_COOKIE_PATH = '/api/auth/google';
const OAUTH_STATE_BYTES = 24;
const OAUTH_STATE_TTL_MS = 10 * 60 * 1000;
const INVALID_STATE_MESSAGE = 'Invalid authorization request state.';

function pickCallback<T>(metaOrCallback: Metadata | T, callback: T | undefined): T {
  return (callback ?? metaOrCallback) as T;
}

export class OAuthStateCookieStore implements StateStore {
  constructor(private readonly secure: boolean) {}

  public store(req: Request, callback: StateStoreStoreCallback): void;
  public store(req: Request, meta: Metadata, callback: StateStoreStoreCallback): void;
  public store(
    req: Request,
    metaOrCallback: Metadata | StateStoreStoreCallback,
    callback?: StateStoreStoreCallback,
  ): void {
    const done = pickCallback(metaOrCallback, callback);
    const state = randomBytes(OAUTH_STATE_BYTES).toString('hex');
    req.res?.cookie(OAUTH_STATE_COOKIE_NAME, state, {
      httpOnly: true,
      sameSite: 'lax',
      secure: this.secure,
      path: OAUTH_STATE_COOKIE_PATH,
      maxAge: OAUTH_STATE_TTL_MS,
    });
    done(null, state);
  }

  public verify(req: Request, state: string, callback: StateStoreVerifyCallback): void;
  public verify(req: Request, state: string, meta: Metadata, callback: StateStoreVerifyCallback): void;
  public verify(
    req: Request,
    providedState: string,
    metaOrCallback: Metadata | StateStoreVerifyCallback,
    callback?: StateStoreVerifyCallback,
  ): void {
    const done = pickCallback(metaOrCallback, callback);
    const expectedState = readCookie(req, OAUTH_STATE_COOKIE_NAME);
    req.res?.clearCookie(OAUTH_STATE_COOKIE_NAME, { path: OAUTH_STATE_COOKIE_PATH });
    if (!expectedState || !providedState || !isSameSecret(expectedState, providedState)) {
      done(null, false, { message: INVALID_STATE_MESSAGE });
      return;
    }
    done(null, true, providedState);
  }
}
