// Page metadata builder: Vietnamese title and description, absolute canonical URL and Open Graph tags
import type { Metadata } from 'next';
import { absoluteUrl } from '@/lib/site-url';
import { httpsImage } from './structured-data';

export const SITE_NAME = 'HaNoiCuisine';

export type PageMetadataInput = {
    title: string;
    description: string;
    path: string;
    type?: 'website' | 'article';
    image?: string | null;
    publishedTime?: string;
    noindex?: boolean;
};

export const NOINDEX: Metadata['robots'] = { index: false, follow: true };

export function pageMetadata(input: PageMetadataInput): Metadata {
    const url = absoluteUrl(input.path);
    const image = httpsImage(input.image);
    const shared = {
        title: input.title,
        description: input.description,
        url,
        siteName: SITE_NAME,
        locale: 'vi_VN',
        ...(image ? { images: [{ url: image }] } : {}),
    };
    return {
        title: input.title,
        description: input.description,
        alternates: { canonical: url },
        openGraph:
            input.type === 'article'
                ? { ...shared, type: 'article', ...(input.publishedTime ? { publishedTime: input.publishedTime } : {}) }
                : { ...shared, type: 'website' },
        ...(input.noindex ? { robots: NOINDEX } : {}),
    };
}
