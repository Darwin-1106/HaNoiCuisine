// Signed-in reader's own review and saved state for one restaurant, read per request and never cached
import 'server-only';
import { unstable_rethrow } from 'next/navigation';
import { apiGetAsUser } from '@/lib/api/server';
import { ApiError } from '@/lib/api/errors';
import type { Review } from '@/lib/api/types';
import { getCurrentUser } from '@/lib/auth';
import { getSlug } from '@/lib/search-params';

export type Viewer =
    | { status: 'anonymous' }
    | { status: 'unavailable' }
    | { status: 'signed-in'; review: Review | null; saved: boolean };

const ANONYMOUS: Viewer = { status: 'anonymous' };

async function readOwnReview(path: string): Promise<Review | null | undefined> {
    try {
        const data = await apiGetAsUser<{ review: Review }>(`${path}/reviews/me`);
        return data ? data.review : undefined;
    } catch (error) {
        if (error instanceof ApiError && error.status === 404) {
            return null;
        }
        throw error;
    }
}

export async function loadViewer(slug: string): Promise<Viewer> {
    const safeSlug = getSlug({ slug }, 'slug');
    if (!safeSlug) {
        return ANONYMOUS;
    }
    try {
        if (!(await getCurrentUser())) {
            return ANONYMOUS;
        }
        const path = `/restaurants/${encodeURIComponent(safeSlug)}`;
        const [review, favorite] = await Promise.all([
            readOwnReview(path),
            apiGetAsUser<{ saved: boolean }>(`${path}/favorite`),
        ]);
        if (review === undefined || !favorite) {
            return ANONYMOUS;
        }
        return { status: 'signed-in', review, saved: favorite.saved === true };
    } catch (error) {
        unstable_rethrow(error);
        return { status: 'unavailable' };
    }
}
