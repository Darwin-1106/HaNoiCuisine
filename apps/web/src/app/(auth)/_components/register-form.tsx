// Sign-up form: name, email and password checks, POST /auth/register through the proxy, then the safe next page
'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useRef, useState, type FormEvent } from 'react';
import { buttonClasses } from '@/components/ui/button';
import { apiFetch } from '@/lib/api/client';
import { ApiError } from '@/lib/api/errors';
import { safeNextPath } from '@/lib/safe-path';
import { withNext } from '../_lib/next-path';
import {
    PASSWORD_MAX,
    PASSWORD_MIN,
    mapServerFieldErrors,
    validateRegister,
    type FieldErrors,
    type RegisterValues,
} from '../_lib/validation';
import { FormAlert, submitErrorMessage } from './form-alert';
import { TextField } from './text-field';

type Field = keyof RegisterValues;
const FIELDS: readonly Field[] = ['name', 'email', 'password'];

export function RegisterForm({ next }: { next: string }) {
    const router = useRouter();
    const [values, setValues] = useState<RegisterValues>({ name: '', email: '', password: '' });
    const [errors, setErrors] = useState<FieldErrors<Field>>({});
    const [formError, setFormError] = useState<string | null>(null);
    const [pending, setPending] = useState(false);
    const nameRef = useRef<HTMLInputElement>(null);
    const emailRef = useRef<HTMLInputElement>(null);
    const passwordRef = useRef<HTMLInputElement>(null);

    const update = (field: Field, value: string) => {
        setValues((current) => ({ ...current, [field]: value }));
        setErrors((current) => ({ ...current, [field]: undefined }));
    };

    const showErrors = (found: FieldErrors<Field>) => {
        setErrors(found);
        const first = FIELDS.find((field) => found[field]);
        if (first) {
            ({ name: nameRef, email: emailRef, password: passwordRef })[first].current?.focus();
        }
    };

    const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setFormError(null);
        const found = validateRegister(values);
        if (Object.keys(found).length > 0) {
            showErrors(found);
            return;
        }
        setPending(true);
        try {
            await apiFetch('/auth/register', {
                method: 'POST',
                json: { name: values.name.trim(), email: values.email.trim(), password: values.password },
            });
        } catch (error) {
            setPending(false);
            if (error instanceof ApiError && error.status === 400) {
                const mapped = mapServerFieldErrors(
                    error.fieldErrors,
                    FIELDS,
                    `Mật khẩu cần từ ${PASSWORD_MIN} đến ${PASSWORD_MAX} ký tự.`,
                );
                if (Object.keys(mapped).length > 0) {
                    showErrors(mapped);
                    return;
                }
            }
            if (error instanceof ApiError && error.status === 409) {
                setErrors({ email: 'Email này đã có tài khoản. Hãy đăng nhập hoặc dùng email khác.' });
                emailRef.current?.focus();
            }
            setFormError(submitErrorMessage(error));
            return;
        }
        router.replace(safeNextPath(next));
        router.refresh();
    };

    return (
        <form noValidate onSubmit={onSubmit} className="flex flex-col gap-5">
            <FormAlert message={formError} />
            <TextField
                ref={nameRef}
                label="Tên hiển thị"
                name="name"
                autoComplete="name"
                placeholder="Nguyễn Văn A"
                value={values.name}
                error={errors.name}
                onChange={(event) => update('name', event.target.value)}
            />
            <TextField
                ref={emailRef}
                label="Email"
                type="email"
                name="email"
                autoComplete="email"
                inputMode="email"
                placeholder="ban@vidu.com"
                helper="Chúng tôi không chia sẻ email của bạn"
                value={values.email}
                error={errors.email}
                onChange={(event) => update('email', event.target.value)}
            />
            <TextField
                ref={passwordRef}
                label="Mật khẩu"
                type="password"
                name="password"
                autoComplete="new-password"
                helper={`Ít nhất ${PASSWORD_MIN} ký tự`}
                value={values.password}
                error={errors.password}
                onChange={(event) => update('password', event.target.value)}
            />
            <button type="submit" disabled={pending} className={buttonClasses('primary', 'lg', 'w-full')}>
                {pending ? 'Đang tạo tài khoản…' : 'Tạo tài khoản'}
            </button>
            <p className="flex flex-wrap items-center justify-center gap-1.5 text-sm/[22px] text-ink-secondary">
                Đã có tài khoản?
                <Link
                    href={withNext('/dang-nhap', next)}
                    className="rounded-sm text-sm font-semibold text-ink-brand hover:text-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                >
                    Đăng nhập
                </Link>
            </p>
        </form>
    );
}
