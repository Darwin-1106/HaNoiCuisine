// Sign-out action shared by the account menu and the menu drawer: POST /auth/logout, refresh, then go home
'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useState } from 'react';
import { apiFetch } from '@/lib/api/client';

export const LOGOUT_ERROR = 'Chưa đăng xuất được, vui lòng thử lại.';

export function useLogout() {
    const router = useRouter();
    const [pending, setPending] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const logout = useCallback(async (): Promise<boolean> => {
        setPending(true);
        setError(null);
        try {
            await apiFetch('/auth/logout', { method: 'POST' });
        } catch {
            setError(LOGOUT_ERROR);
            setPending(false);
            return false;
        }
        router.replace('/');
        router.refresh();
        setPending(false);
        return true;
    }, [router]);

    return { logout, pending, error };
}
