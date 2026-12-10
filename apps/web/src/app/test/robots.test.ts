// robots.txt tests: rules keep private and auth pages in both locales, admin and API out, and link the sitemap
import { describe, expect, it, vi } from 'vitest';
import robots, { dynamic } from '../robots';

describe('robots', () => {
    it('allows public pages, disallows private paths and links the sitemap', () => {
        vi.stubEnv('SITE_URL', 'https://hanoicuisine.test');

        expect(robots()).toEqual({
            rules: [
                {
                    userAgent: '*',
                    allow: '/',
                    disallow: [
                        '/admin',
                        '/yeu-thich',
                        '/dang-nhap',
                        '/dang-ky',
                        '/en/yeu-thich',
                        '/en/dang-nhap',
                        '/en/dang-ky',
                        '/api',
                    ],
                },
            ],
            sitemap: 'https://hanoicuisine.test/sitemap.xml',
        });
    });

    it('reads SITE_URL per request instead of at build time', () => {
        expect(dynamic).toBe('force-dynamic');
        vi.stubEnv('SITE_URL', '');
        expect(() => robots()).toThrow(/SITE_URL/);
    });
});
