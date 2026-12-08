// Viewer loader tests: anonymous, own review and saved state, missing review, expired session and API outage
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiGetAsUser } from '@/lib/api/server';
import { ApiError } from '@/lib/api/errors';
import type { PublicUser, Review } from '@/lib/api/types';
import { getCurrentUser } from '@/lib/auth';
import { loadViewer } from '../viewer';

vi.mock('@/lib/api/server', () => ({ apiGetAsUser: vi.fn() }));
vi.mock('@/lib/auth', () => ({ getCurrentUser: vi.fn() }));
vi.mock('next/navigation', () => ({ unstable_rethrow: vi.fn() }));

const reader = { id: 5, name: 'Toàn', role: 'USER' } as unknown as PublicUser;

const mine: Review = {
    id: 9,
    rating: 4,
    comment: 'Ngon',
    createdAt: '2026-12-01T03:00:00.000Z',
    user: { name: 'Toàn' },
};

function answer(review: Review | Error | null, saved: unknown) {
    vi.mocked(apiGetAsUser).mockImplementation(async (path: string) => {
        if (path.endsWith('/reviews/me')) {
            if (review instanceof Error) {
                throw review;
            }
            return review ? { review } : null;
        }
        return saved;
    });
}

describe('loadViewer', () => {
    beforeEach(() => {
        vi.mocked(getCurrentUser).mockResolvedValue(reader);
    });

    it('is anonymous without a session and reads nothing else', async () => {
        vi.mocked(getCurrentUser).mockResolvedValue(null);

        await expect(loadViewer('pho-thin-lo-duc')).resolves.toEqual({ status: 'anonymous' });
        expect(apiGetAsUser).not.toHaveBeenCalled();
    });

    it('never calls the API for malformed slugs', async () => {
        await expect(loadViewer('../admin')).resolves.toEqual({ status: 'anonymous' });
        expect(getCurrentUser).not.toHaveBeenCalled();
        expect(apiGetAsUser).not.toHaveBeenCalled();
    });

    it('reads the own review and saved state for the restaurant', async () => {
        answer(mine, { saved: true });

        await expect(loadViewer('pho-thin-lo-duc')).resolves.toEqual({
            status: 'signed-in',
            review: mine,
            saved: true,
        });
        expect(apiGetAsUser).toHaveBeenCalledWith('/restaurants/pho-thin-lo-duc/reviews/me');
        expect(apiGetAsUser).toHaveBeenCalledWith('/restaurants/pho-thin-lo-duc/favorite');
    });

    it('treats a 404 on the own review as no review yet', async () => {
        answer(new ApiError(404, 'Không tìm thấy đánh giá'), { saved: false });

        await expect(loadViewer('pho-thin-lo-duc')).resolves.toEqual({
            status: 'signed-in',
            review: null,
            saved: false,
        });
    });

    it('falls back to anonymous when the session expires between calls', async () => {
        answer(null, { saved: true });

        await expect(loadViewer('pho-thin-lo-duc')).resolves.toEqual({ status: 'anonymous' });
    });

    it('reports unavailable on other API errors', async () => {
        answer(new ApiError(500, 'Lỗi máy chủ'), { saved: true });

        await expect(loadViewer('pho-thin-lo-duc')).resolves.toEqual({ status: 'unavailable' });
    });
});
