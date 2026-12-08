// Client search over an admin list endpoint (GET with optional q) for the dish and tag pickers
'use client';

import { useState } from 'react';
import type { Page } from '@/lib/api/admin-types';
import { apiFetch } from '@/lib/api/client';
import { ApiError } from '@/lib/api/errors';
import { NETWORK_ERROR, SESSION_EXPIRED } from '@/components/admin/use-admin-mutation';
import { PICKER_LIMIT } from './restaurant-form-utils';

const MAX_Q = 100;

export function searchPath(path: string, q: string): string {
    const params = new URLSearchParams({ limit: String(PICKER_LIMIT) });
    const term = q.trim().slice(0, MAX_Q).trim();
    if (term) {
        params.set('q', term);
    }
    return `${path}?${params.toString()}`;
}

export function useAdminSearch<T>(path: string, initial: Page<T>) {
    const [result, setResult] = useState<Page<T>>(initial);
    const [query, setQuery] = useState('');
    const [searching, setSearching] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [expired, setExpired] = useState(false);

    const search = async () => {
        setSearching(true);
        setError(null);
        setExpired(false);
        try {
            setResult(await apiFetch<Page<T>>(searchPath(path, query)));
        } catch (caught) {
            if (caught instanceof ApiError) {
                setExpired(caught.status === 401);
                setError(caught.status === 401 ? SESSION_EXPIRED : caught.message);
            } else {
                setError(NETWORK_ERROR);
            }
        } finally {
            setSearching(false);
        }
    };

    return { result, query, setQuery, searching, error, expired, search };
}

export type AdminSearch<T> = ReturnType<typeof useAdminSearch<T>>;
