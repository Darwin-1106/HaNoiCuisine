// Current reader tests: returns the user, reads an API outage as signed out, and rethrows Next control-flow errors
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { unstable_rethrow } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import { readCurrentUser } from '../current-user';

vi.mock('@/lib/auth', () => ({
    getCurrentUser: vi.fn(),
}));

vi.mock('next/navigation', () => ({
    unstable_rethrow: vi.fn(),
}));

const lan = { id: 1, email: 'lan@vidu.com', name: 'Lan', role: 'USER' as const };

describe('readCurrentUser', () => {
    beforeEach(() => {
        vi.mocked(unstable_rethrow).mockImplementation((error: unknown) => {
            if (error instanceof Error && error.message === 'NEXT_CONTROL') {
                throw error;
            }
        });
    });

    it('returns the signed-in user', async () => {
        vi.mocked(getCurrentUser).mockResolvedValue(lan);

        await expect(readCurrentUser()).resolves.toEqual(lan);
    });

    it('returns null when signed out', async () => {
        vi.mocked(getCurrentUser).mockResolvedValue(null);

        await expect(readCurrentUser()).resolves.toBeNull();
    });

    it('returns null when the API is unreachable', async () => {
        vi.mocked(getCurrentUser).mockRejectedValue(new Error('fetch failed'));

        await expect(readCurrentUser()).resolves.toBeNull();
    });

    it('rethrows Next control-flow errors', async () => {
        vi.mocked(getCurrentUser).mockRejectedValue(new Error('NEXT_CONTROL'));

        await expect(readCurrentUser()).rejects.toThrow('NEXT_CONTROL');
    });
});
