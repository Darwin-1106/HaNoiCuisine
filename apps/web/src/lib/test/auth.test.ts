// getCurrentUser tests: reads /auth/me as the user and returns the user or null
import { describe, expect, it, vi } from 'vitest';
import { apiGetAsUser } from '../api/server';
import { getCurrentUser } from '../auth';

vi.mock('../api/server', () => ({ apiGetAsUser: vi.fn() }));

const getAsUser = vi.mocked(apiGetAsUser);

describe('getCurrentUser', () => {
    it('returns the user from /auth/me', async () => {
        const user = { id: 1, email: 'an@example.test', name: 'An', role: 'USER' as const };
        getAsUser.mockResolvedValue({ user });

        await expect(getCurrentUser()).resolves.toEqual(user);
        expect(getAsUser).toHaveBeenCalledWith('/auth/me');
    });

    it('returns null when there is no session', async () => {
        getAsUser.mockResolvedValue(null);

        await expect(getCurrentUser()).resolves.toBeNull();
    });

    it('returns null when the body has no user', async () => {
        getAsUser.mockResolvedValue({});

        await expect(getCurrentUser()).resolves.toBeNull();
    });

    it('propagates API errors', async () => {
        getAsUser.mockRejectedValue(new Error('down'));

        await expect(getCurrentUser()).rejects.toThrow('down');
    });
});
