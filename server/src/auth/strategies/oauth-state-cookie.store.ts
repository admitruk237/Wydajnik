import { randomBytes, timingSafeEqual } from 'crypto';
import type { Request } from 'express';
import type {
  Metadata,
  StateStore,
  StateStoreStoreCallback,
  StateStoreVerifyCallback,
} from 'passport-oauth2';

export const OAUTH_STATE_COOKIE_NAME = 'oauthState';
export const OAUTH_STATE_COOKIE_PATH = '/api/auth/google';
const OAUTH_STATE_BYTES = 24;
const OAUTH_STATE_TTL_MS = 10 * 60 * 1000;
const INVALID_STATE_MESSAGE = 'Invalid authorization request state.';

function isSameState(expected: string, provided: string): boolean {
  const expectedBuffer = Buffer.from(expected);
  const providedBuffer = Buffer.from(provided);
  return expectedBuffer.length === providedBuffer.length && timingSafeEqual(expectedBuffer, providedBuffer);
}

function pickCallback<T>(metaOrCallback: Metadata | T, callback: T | undefined): T {
  return (callback ?? metaOrCallback) as T;
}

export class OAuthStateCookieStore implements StateStore {
  constructor(private readonly secure: boolean) {}

  store(req: Request, callback: StateStoreStoreCallback): void;
  store(req: Request, meta: Metadata, callback: StateStoreStoreCallback): void;
  store(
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

  verify(req: Request, state: string, callback: StateStoreVerifyCallback): void;
  verify(req: Request, state: string, meta: Metadata, callback: StateStoreVerifyCallback): void;
  verify(
    req: Request,
    providedState: string,
    metaOrCallback: Metadata | StateStoreVerifyCallback,
    callback?: StateStoreVerifyCallback,
  ): void {
    const done = pickCallback(metaOrCallback, callback);
    const cookies: Record<string, string | undefined> = req.cookies ?? {};
    const expectedState = cookies[OAUTH_STATE_COOKIE_NAME];
    req.res?.clearCookie(OAUTH_STATE_COOKIE_NAME, { path: OAUTH_STATE_COOKIE_PATH });
    if (!expectedState || !providedState || !isSameState(expectedState, providedState)) {
      done(null, false, { message: INVALID_STATE_MESSAGE });
      return;
    }
    done(null, true, providedState);
  }
}
