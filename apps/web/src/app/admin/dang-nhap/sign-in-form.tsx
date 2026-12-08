// Admin sign-in form: email and password, admin-only access check, API error messages shown in Vietnamese
'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { flushSync } from 'react-dom';
import { adminButton } from '@/components/admin/button';
import { TextField } from '@/components/admin/fields';
import { Notice } from '@/components/admin/notice';
import { NETWORK_ERROR } from '@/components/admin/use-admin-mutation';
import { apiFetch } from '@/lib/api/client';
import { ApiError } from '@/lib/api/errors';
import type { PublicUser } from '@/lib/api/types';
import { adminNextPath } from './next-path';

type Errors = { email?: string; password?: string };

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const NOT_ADMIN_MESSAGE = 'Tài khoản này không có quyền quản trị';

function validate(email: string, password: string): Errors {
    const errors: Errors = {};
    const trimmed = email.trim();
    if (!trimmed) {
        errors.email = 'Nhập email quản trị.';
    } else if (trimmed.length > 200 || !EMAIL_PATTERN.test(trimmed)) {
        errors.email = 'Email không hợp lệ.';
    }
    if (!password) {
        errors.password = 'Nhập mật khẩu.';
    } else if (password.length > 128) {
        errors.password = 'Mật khẩu tối đa 128 ký tự.';
    }
    return errors;
}

export function SignInForm({ next }: { next: string }) {
    const router = useRouter();
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [errors, setErrors] = useState<Errors>({});
    const [formError, setFormError] = useState<string | null>(null);
    const [pending, setPending] = useState(false);

    const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const found = validate(email, password);
        const form = event.currentTarget;
        flushSync(() => {
            setErrors(found);
            setFormError(null);
        });
        if (found.email || found.password) {
            form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
            return;
        }
        setPending(true);
        try {
            const data = await apiFetch<{ user: PublicUser }>('/auth/login', {
                method: 'POST',
                json: { email: email.trim(), password },
            });
            if (data.user.role === 'ADMIN') {
                router.push(adminNextPath(next));
                router.refresh();
                return;
            }
            await apiFetch('/auth/logout', { method: 'POST' }).catch(() => undefined);
            setPassword('');
            setFormError(NOT_ADMIN_MESSAGE);
        } catch (caught) {
            if (caught instanceof ApiError) {
                setFormError(caught.message);
                setErrors({
                    email: caught.fieldErrors.email ? 'Email không hợp lệ.' : undefined,
                    password: caught.fieldErrors.password ? 'Mật khẩu không hợp lệ.' : undefined,
                });
                if (caught.status === 401) {
                    setPassword('');
                }
            } else {
                setFormError(NETWORK_ERROR);
            }
        }
        setPending(false);
    };

    return (
        <form
            noValidate
            onSubmit={onSubmit}
            aria-labelledby="admin-sign-in-title"
            className="flex w-full max-w-[420px] flex-col gap-5 rounded-3xl bg-surface p-7 shadow-[0_12px_32px_rgba(43,29,20,0.14)] sm:p-9"
        >
            <h1 id="admin-sign-in-title" className="font-serif text-heading-s text-ink">
                Đăng nhập quản trị
            </h1>
            {formError ? <Notice tone="error">{formError}</Notice> : null}
            <TextField
                label="Email quản trị"
                name="email"
                type="email"
                autoComplete="username"
                placeholder="admin@vidu.com"
                required
                maxLength={200}
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                error={errors.email}
            />
            <TextField
                label="Mật khẩu"
                name="password"
                type="password"
                autoComplete="current-password"
                required
                maxLength={128}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                error={errors.password}
            />
            <button
                type="submit"
                disabled={pending}
                aria-busy={pending ? true : undefined}
                className={adminButton('primary', 'lg', 'w-full')}
            >
                {pending ? 'Đang đăng nhập...' : 'Đăng nhập'}
            </button>
            <p className="text-xs/4 font-medium text-ink-muted">Chỉ tài khoản có vai trò Quản trị mới vào được.</p>
        </form>
    );
}
