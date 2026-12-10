// Revalidate action tests: only signed-in readers with a valid slug can drop the cached restaurant page in each locale
import { revalidatePath } from 'next/cache';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { readCurrentUser } from '@/components/layout/current-user';
import type { PublicUser } from '@/lib/api/types';
import { revalidateRestaurant } from '../actions';

vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }));
vi.mock('@/components/layout/current-user', () => ({ readCurrentUser: vi.fn() }));

describe('revalidateRestaurant', () => {
    beforeEach(() => {
        vi.mocked(readCurrentUser).mockResolvedValue({ id: 5, name: 'Toàn' } as unknown as PublicUser);
    });

    it('revalidates the restaurant route of every locale for a signed-in reader', async () => {
        await revalidateRestaurant('pho-thin-lo-duc');

        expect(vi.mocked(revalidatePath).mock.calls).toEqual([
            ['/vi/quan-an/pho-thin-lo-duc'],
            ['/en/quan-an/pho-thin-lo-duc'],
        ]);
    });

    it('does nothing for anonymous callers', async () => {
        vi.mocked(readCurrentUser).mockResolvedValue(null);

        await revalidateRestaurant('pho-thin-lo-duc');

        expect(revalidatePath).not.toHaveBeenCalled();
    });

    it('ignores malformed slugs', async () => {
        await revalidateRestaurant('../../admin');

        expect(revalidatePath).not.toHaveBeenCalled();
        expect(readCurrentUser).not.toHaveBeenCalled();
    });
});
