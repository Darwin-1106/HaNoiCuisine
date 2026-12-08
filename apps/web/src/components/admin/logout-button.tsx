// Sign-out button: ends the session through the API, then returns to the admin sign-in page
'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { apiFetch } from '@/lib/api/client';
import { AdminIcon } from './icons';

export function LogoutButton({ className = '' }: { className?: string }) {
    const router = useRouter();
    const [pending, setPending] = useState(false);
    const [failed, setFailed] = useState(false);

    const logout = async () => {
        setPending(true);
        setFailed(false);
        try {
            await apiFetch('/auth/logout', { method: 'POST' });
            router.push('/admin/dang-nhap');
            router.refresh();
        } catch {
            setFailed(true);
            setPending(false);
        }
    };

    return (
        <span className="inline-flex flex-col items-end gap-1">
            <button
                type="button"
                onClick={logout}
                disabled={pending}
                aria-busy={pending ? true : undefined}
                className={`inline-flex min-h-10 items-center gap-2 rounded-full border border-line-strong bg-surface px-4 py-2 text-sm font-semibold text-ink transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:opacity-50 ${className}`.trim()}
            >
                <AdminIcon name="logout" className="size-4" />
                {pending ? 'Đang đăng xuất...' : 'Đăng xuất'}
            </button>
            {failed ? (
                <span role="alert" className="text-xs/4 font-medium text-ink-brand">
                    Không đăng xuất được, thử lại.
                </span>
            ) : null}
        </span>
    );
}
