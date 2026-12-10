// Labelled form field with helper or error text, and an optional show/hide toggle for passwords
'use client';

import { Eye, EyeOff } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useId, useState, type InputHTMLAttributes, type Ref } from 'react';

type TextFieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'id' | 'type'> & {
    label: string;
    type?: 'text' | 'email' | 'password';
    helper?: string;
    error?: string;
    ref?: Ref<HTMLInputElement>;
};

export function TextField({ label, type = 'text', helper, error, ref, ...inputProps }: TextFieldProps) {
    const t = useTranslations('auth.fields');
    const id = useId();
    const messageId = `${id}-message`;
    const [visible, setVisible] = useState(false);
    const isPassword = type === 'password';
    const message = error ?? helper;

    return (
        <div className="flex flex-col gap-2">
            <label htmlFor={id} className="text-sm font-semibold text-ink">
                {label}
            </label>
            <div className="relative">
                <input
                    ref={ref}
                    id={id}
                    type={isPassword && visible ? 'text' : type}
                    aria-invalid={error ? true : undefined}
                    aria-describedby={message ? messageId : undefined}
                    className={`w-full rounded-[10px] border bg-surface px-4 py-3 text-base/[26px] text-ink placeholder:text-ink-muted focus:border-line-brand focus:ring-1 focus:ring-line-brand focus:outline-none ${
                        error ? 'border-line-brand ring-1 ring-line-brand' : 'border-line-input'
                    } ${isPassword ? 'pr-12' : ''}`}
                    {...inputProps}
                />
                {isPassword ? (
                    <button
                        type="button"
                        aria-label={t('showPassword')}
                        aria-pressed={visible}
                        onClick={() => setVisible((value) => !value)}
                        className="absolute inset-y-0 right-1 my-auto flex size-10 items-center justify-center rounded-full text-ink-secondary transition-colors hover:text-ink focus-visible:outline-2 focus-visible:outline-brand"
                    >
                        {visible ? (
                            <EyeOff aria-hidden="true" className="size-5" />
                        ) : (
                            <Eye aria-hidden="true" className="size-5" />
                        )}
                    </button>
                ) : null}
            </div>
            {message ? (
                <p
                    id={messageId}
                    className={`text-xs font-medium tracking-[0.2px] ${error ? 'text-ink-brand' : 'text-ink-muted'}`}
                >
                    {message}
                </p>
            ) : null}
        </div>
    );
}
