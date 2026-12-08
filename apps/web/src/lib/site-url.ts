// Public site origin from SITE_URL, read at request time for canonical links, sitemap, robots and JSON-LD
import { requireOriginEnv } from './env';

export function siteUrl(): string {
    return requireOriginEnv('SITE_URL');
}

export function absoluteUrl(path: string): string {
    if (!path.startsWith('/') || path.startsWith('//')) {
        throw new Error('absoluteUrl expects a site-relative path starting with a single "/"');
    }
    return `${siteUrl()}${path}`;
}
