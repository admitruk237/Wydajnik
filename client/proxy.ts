import { NextResponse, type NextRequest } from 'next/server';
import createMiddleware from 'next-intl/middleware';
import { routing, type AppLocale } from './i18n/routing';
import { SESSION_HINT_COOKIE } from './shared/config/sessionHint';
import { getSessionRedirect, parseSessionHint } from './shared/lib/sessionRedirect';

const intlMiddleware = createMiddleware(routing);

const LOCALE_COOKIE = 'NEXT_LOCALE';
const API_PATH_PREFIX = '/api/';
const CLIENT_IP_HEADER = 'x-wydajnik-client-ip';
const PROXY_SECRET_HEADER = 'x-wydajnik-proxy-secret';
const LOCALE_COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 365;

function isAppLocale(value: string | undefined): value is AppLocale {
  return routing.locales.includes(value as AppLocale);
}

function getPathnameLocale(pathname: string): AppLocale | null {
  const firstSegment = pathname.split('/')[1];
  return isAppLocale(firstSegment) ? firstSegment : null;
}

function visitorIp(request: NextRequest): string {
  const flyClientIp = request.headers.get('fly-client-ip');
  const forwardedFor = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  return flyClientIp ?? forwardedFor ?? '';
}

function forwardVisitorIp(request: NextRequest): NextResponse {
  const headers = new Headers(request.headers);
  headers.delete(CLIENT_IP_HEADER);
  headers.delete(PROXY_SECRET_HEADER);
  const secret = process.env.PROXY_SHARED_SECRET;
  const ip = visitorIp(request);
  if (secret && ip) {
    headers.set(CLIENT_IP_HEADER, ip);
    headers.set(PROXY_SECRET_HEADER, secret);
  }
  return NextResponse.next({ request: { headers } });
}

function pageWithoutLocale(pathname: string, urlLocale: AppLocale | null): string {
  if (!urlLocale) return pathname;
  const rest = pathname.slice(urlLocale.length + 1);
  return rest === '' ? '/' : rest;
}

function redirectBySession(request: NextRequest, urlLocale: AppLocale | null): NextResponse | null {
  const hint = parseSessionHint(request.cookies.get(SESSION_HINT_COOKIE)?.value);
  const page = pageWithoutLocale(request.nextUrl.pathname, urlLocale);
  const target = getSessionRedirect(page, hint);
  if (!target) return null;
  const url = request.nextUrl.clone();
  const localePrefix = urlLocale ? `/${urlLocale}` : '';
  url.pathname = target === '/' && localePrefix ? localePrefix : `${localePrefix}${target}`;
  return NextResponse.redirect(url);
}

// localeDetection is off (see i18n/routing.ts), so next-intl itself never
// reads the cookie — a bare URL would always land on the default locale.
// This wrapper restores exactly one behavior: once a user has picked a
// language, every future visit opens in it.
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (pathname.startsWith(API_PATH_PREFIX)) return forwardVisitorIp(request);
  const urlLocale = getPathnameLocale(pathname);
  const savedLocale = request.cookies.get(LOCALE_COOKIE)?.value;

  if (!urlLocale && isAppLocale(savedLocale) && savedLocale !== routing.defaultLocale) {
    const url = request.nextUrl.clone();
    url.pathname = `/${savedLocale}${pathname === '/' ? '' : pathname}`;
    return NextResponse.redirect(url);
  }

  const sessionRedirect = redirectBySession(request, urlLocale);
  if (sessionRedirect) return sessionRedirect;

  const response = intlMiddleware(request);

  if (urlLocale && urlLocale !== savedLocale) {
    response.cookies.set(LOCALE_COOKIE, urlLocale, {
      maxAge: LOCALE_COOKIE_MAX_AGE_SECONDS,
      path: '/',
    });
  }

  return response;
}

export const config = {
  matcher: ['/((?!api|_next|_vercel|.*\\..*).*)', '/api/:path*'],
};
