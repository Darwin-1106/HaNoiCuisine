// Sign-out action shared by the account menu and the menu drawer: POST /auth/logout, refresh, then go home
'use client';

import { useTranslations } from 'next-intl';
import { useCallback, useState } from 'react';
import { useRouter } from '@/i18n/navigation';
import { apiFetch } from '@/lib/api/client';

export function useLogout() {
    const router = useRouter();
    const t = useTranslations('layout.account');
    const [pending, setPending] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const logout = useCallback(async (): Promise<boolean> => {
        setPending(true);
        setError(null);
        try {
            await apiFetch('/auth/logout', { method: 'POST' });
        } catch {
            setError(t('signOutError'));
            setPending(false);
            return false;
        }
        router.replace('/');
        router.refresh();
        setPending(false);
        return true;
    }, [router, t]);

    return { logout, pending, error };
}
