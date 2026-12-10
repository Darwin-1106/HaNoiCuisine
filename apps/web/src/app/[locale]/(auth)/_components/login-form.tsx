// Sign-in form: client checks, POST /auth/login through the proxy, localized errors, then back to the safe next page
'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { useRef, useState, type FormEvent } from 'react';
import { buttonClasses } from '@/components/ui/button';
import { Link } from '@/i18n/navigation';
import { apiFetch } from '@/lib/api/client';
import { ApiError } from '@/lib/api/errors';
import { safeNextPath } from '@/lib/safe-path';
import { homePath, withNext } from '../_lib/next-path';
import { LIMITS, mapServerFieldErrors, validateLogin, type FieldErrors, type LoginValues } from '../_lib/validation';
import { FormAlert, submitErrorKey, type SubmitErrorKey } from './form-alert';
import { TextField } from './text-field';

type Field = keyof LoginValues;
const FIELDS: readonly Field[] = ['email', 'password'];

export function LoginForm({ next }: { next: string }) {
    const t = useTranslations('auth');
    const home = homePath(useLocale());
    const router = useRouter();
    const [values, setValues] = useState<LoginValues>({ email: '', password: '' });
    const [errors, setErrors] = useState<FieldErrors<Field>>({});
    const [formError, setFormError] = useState<SubmitErrorKey | null>(null);
    const [pending, setPending] = useState(false);
    const emailRef = useRef<HTMLInputElement>(null);
    const passwordRef = useRef<HTMLInputElement>(null);

    const fieldError = (field: Field) => {
        const key = errors[field];
        return key ? t(`validation.${key}`, LIMITS) : undefined;
    };

    const update = (field: Field, value: string) => {
        setValues((current) => ({ ...current, [field]: value }));
        setErrors((current) => ({ ...current, [field]: undefined }));
    };

    const showErrors = (found: FieldErrors<Field>) => {
        setErrors(found);
        const first = FIELDS.find((field) => found[field]);
        if (first) {
            (first === 'email' ? emailRef : passwordRef).current?.focus();
        }
    };

    const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setFormError(null);
        const found = validateLogin(values);
        if (Object.keys(found).length > 0) {
            showErrors(found);
            return;
        }
        setPending(true);
        try {
            await apiFetch('/auth/login', {
                method: 'POST',
                json: { email: values.email.trim(), password: values.password },
            });
        } catch (error) {
            setPending(false);
            if (error instanceof ApiError && error.status === 400) {
                const mapped = mapServerFieldErrors(error.fieldErrors, FIELDS, 'passwordInvalid');
                if (Object.keys(mapped).length > 0) {
                    showErrors(mapped);
                    return;
                }
            }
            setFormError(submitErrorKey(error, 'login'));
            return;
        }
        router.replace(safeNextPath(next, home));
        router.refresh();
    };

    return (
        <form noValidate onSubmit={onSubmit} className="flex flex-col gap-5">
            <FormAlert message={formError ? t(`errors.${formError}`) : null} />
            <TextField
                ref={emailRef}
                label={t('fields.email')}
                type="email"
                name="email"
                autoComplete="email"
                inputMode="email"
                placeholder={t('fields.emailPlaceholder')}
                value={values.email}
                error={fieldError('email')}
                onChange={(event) => update('email', event.target.value)}
            />
            <TextField
                ref={passwordRef}
                label={t('fields.password')}
                type="password"
                name="password"
                autoComplete="current-password"
                value={values.password}
                error={fieldError('password')}
                onChange={(event) => update('password', event.target.value)}
            />
            <button type="submit" disabled={pending} className={buttonClasses('primary', 'lg', 'w-full')}>
                {pending ? t('login.pending') : t('login.submit')}
            </button>
            <p className="flex flex-wrap items-center justify-center gap-1.5 text-sm/[22px] text-ink-secondary">
                {t('login.switchPrompt')}
                <Link
                    href={withNext('/dang-ky', next, home)}
                    className="rounded-sm text-sm font-semibold text-ink-brand hover:text-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                >
                    {t('login.switchLink')}
                </Link>
            </p>
        </form>
    );
}
