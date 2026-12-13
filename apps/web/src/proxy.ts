// Locale proxy: next-intl routing for public pages only, never for the API proxy, admin, Next internals, the app icon or files
import createMiddleware from 'next-intl/middleware';
import { routing } from './i18n/routing';

export default createMiddleware(routing);

export const config = {
    matcher: [
        '/((?!api(?:/|$)|admin(?:/|$)|_next(?:/|$)|_vercel(?:/|$)|robots\\.txt$|sitemap\\.xml$|icon$|.*\\..*).*)',
    ],
};
