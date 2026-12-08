// Hook for admin writes: calls apiFetch, tracks pending, Vietnamese error and field errors, then refreshes the page
'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useState } from 'react';
import { apiFetch } from '@/lib/api/client';
import { ApiError } from '@/lib/api/errors';
import { localizeFieldErrors } from './form-utils';

export type AdminMutationMethod = 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export type AdminMutationOptions = {
    fieldMessages?: Record<string, string>;
    refresh?: boolean;
};

export type AdminMutationResult<T> = { ok: true; data: T } | { ok: false; status: number };

export type AdminMutation = {
    run: <T = undefined>(path: string, method: AdminMutationMethod, json?: unknown) => Promise<AdminMutationResult<T>>;
    pending: boolean;
    error: string | null;
    status: number | null;
    fieldErrors: Record<string, string>;
    reset: () => void;
};

export const NETWORK_ERROR = 'Không kết nối được máy chủ. Vui lòng thử lại.';
export const SESSION_EXPIRED = 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.';

export function useAdminMutation({ fieldMessages, refresh = true }: AdminMutationOptions = {}): AdminMutation {
    const router = useRouter();
    const [pending, setPending] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [status, setStatus] = useState<number | null>(null);
    const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

    const reset = useCallback(() => {
        setError(null);
        setStatus(null);
        setFieldErrors({});
    }, []);

    const run = useCallback(
        async <T = undefined>(
            path: string,
            method: AdminMutationMethod,
            json?: unknown,
        ): Promise<AdminMutationResult<T>> => {
            setPending(true);
            setError(null);
            setStatus(null);
            setFieldErrors({});
            try {
                const data = await apiFetch<T>(path, { method, json });
                if (refresh) {
                    router.refresh();
                }
                return { ok: true, data };
            } catch (caught) {
                if (caught instanceof ApiError) {
                    setStatus(caught.status);
                    setError(caught.status === 401 ? SESSION_EXPIRED : caught.message);
                    setFieldErrors(localizeFieldErrors(caught.fieldErrors, fieldMessages));
                    return { ok: false, status: caught.status };
                }
                setError(NETWORK_ERROR);
                return { ok: false, status: 0 };
            } finally {
                setPending(false);
            }
        },
        [fieldMessages, refresh, router],
    );

    return { run, pending, error, status, fieldErrors, reset };
}
