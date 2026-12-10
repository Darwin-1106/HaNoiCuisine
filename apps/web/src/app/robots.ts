// robots.txt: allow public pages, keep private, auth (in every locale), admin and API paths out, point to the sitemap
import type { MetadataRoute } from 'next';
import { localizedPath } from '@/i18n/paths';
import { routing } from '@/i18n/routing';
import { siteUrl } from '@/lib/site-url';

export const dynamic = 'force-dynamic';

const PRIVATE_PAGES = ['/yeu-thich', '/dang-nhap', '/dang-ky'];

const DISALLOWED_PATHS = [
    '/admin',
    ...routing.locales.flatMap((locale) => PRIVATE_PAGES.map((path) => localizedPath(path, locale))),
    '/api',
];

export default function robots(): MetadataRoute.Robots {
    return {
        rules: [{ userAgent: '*', allow: '/', disallow: DISALLOWED_PATHS }],
        sitemap: `${siteUrl()}/sitemap.xml`,
    };
}
