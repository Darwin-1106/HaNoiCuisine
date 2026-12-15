// Request proxy: next-intl routing for public pages and the requested path for the admin guard, never for the API proxy, Next internals, the app icon or files
import createMiddleware from 'next-intl/middleware';
import { type NextRequest, NextResponse } from 'next/server';
import { ADMIN_PATH_HEADER } from './app/admin/dang-nhap/next-path';
import { routing } from './i18n/routing';

const localeProxy = createMiddleware(routing);

export default function proxy(request: NextRequest) {
    const { pathname, search } = request.nextUrl;
    if (pathname === '/admin' || pathname.startsWith('/admin/')) {
        const requestHeaders = new Headers(request.headers);
        requestHeaders.set(ADMIN_PATH_HEADER, `${pathname}${search}`);
        return NextResponse.next({ request: { headers: requestHeaders } });
    }
    return localeProxy(request);
}

export const config = {
    matcher: ['/((?!api(?:/|$)|_next(?:/|$)|_vercel(?:/|$)|robots\\.txt$|sitemap\\.xml$|icon$|.*\\..*).*)'],
};
