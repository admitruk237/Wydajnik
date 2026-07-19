import { NextResponse, type NextRequest } from 'next/server';
import createMiddleware from 'next-intl/middleware';
import { routing, type AppLocale } from './i18n/routing';

const intlMiddleware = createMiddleware(routing);

const LOCALE_COOKIE = 'NEXT_LOCALE';
const LOCALE_COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 365;

function isAppLocale(value: string | undefined): value is AppLocale {
  return routing.locales.includes(value as AppLocale);
}

function getPathnameLocale(pathname: string): AppLocale | null {
  const firstSegment = pathname.split('/')[1];
  return isAppLocale(firstSegment) ? firstSegment : null;
}

// localeDetection is off (see i18n/routing.ts), so next-intl itself never
// reads the cookie — a bare URL would always land on the default locale.
// This wrapper restores exactly one behavior: once a user has picked a
// language, every future visit opens in it.
export default function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const urlLocale = getPathnameLocale(pathname);
  const savedLocale = request.cookies.get(LOCALE_COOKIE)?.value;

  if (!urlLocale && isAppLocale(savedLocale) && savedLocale !== routing.defaultLocale) {
    const url = request.nextUrl.clone();
    url.pathname = `/${savedLocale}${pathname === '/' ? '' : pathname}`;
    return NextResponse.redirect(url);
  }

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
  matcher: ['/((?!api|_next|_vercel|.*\\..*).*)'],
};
