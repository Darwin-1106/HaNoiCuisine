// robots.txt: allow public pages, keep private, auth, admin and API paths out, point to the sitemap
import type { MetadataRoute } from 'next';
import { siteUrl } from '@/lib/site-url';

export const dynamic = 'force-dynamic';

const DISALLOWED_PATHS = ['/admin', '/yeu-thich', '/dang-nhap', '/dang-ky', '/api'];

export default function robots(): MetadataRoute.Robots {
    return {
        rules: [{ userAgent: '*', allow: '/', disallow: DISALLOWED_PATHS }],
        sitemap: `${siteUrl()}/sitemap.xml`,
    };
}
