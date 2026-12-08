// Labelled admin form fields (text, textarea, number, select, switch, checkbox) with errors wired via aria-describedby
'use client';

import {
    useId,
    type InputHTMLAttributes,
    type ReactNode,
    type SelectHTMLAttributes,
    type TextareaHTMLAttributes,
} from 'react';

export type FieldSize = 'md' | 'sm';

type BaseFieldProps = {
    label: string;
    name: string;
    error?: string;
    hint?: ReactNode;
    required?: boolean;
    size?: FieldSize;
    hideLabel?: boolean;
    className?: string;
};

const boxBase =
    'w-full rounded-[10px] border bg-surface text-ink placeholder:text-ink-muted transition-colors focus:border-line-brand focus:outline-2 focus:outline-offset-0 focus:outline-line-brand disabled:cursor-not-allowed disabled:opacity-50';

function boxClass(size: FieldSize, error: string | undefined, extra = ''): string {
    const sizing = size === 'sm' ? 'min-h-11 px-3 py-2.5 text-sm/[22px]' : 'min-h-13 px-4 py-3 text-base/[26px]';
    const border = error ? 'border-line-brand bg-brand-subtle/40' : 'border-line-input';
    return [boxBase, sizing, border, extra].filter(Boolean).join(' ');
}

function labelClass(size: FieldSize, hidden: boolean | undefined): string {
    if (hidden) {
        return 'sr-only';
    }
    return size === 'sm' ? 'text-xs/4 font-medium text-ink-muted' : 'text-sm/5 font-semibold text-ink';
}

function useFieldIds(hint: ReactNode, error: string | undefined) {
    const id = useId();
    const hintId = hint ? `${id}-hint` : undefined;
    const errorId = error ? `${id}-error` : undefined;
    const describedBy = [errorId, hintId].filter(Boolean).join(' ') || undefined;
    return { id, hintId, errorId, describedBy };
}

function FieldLabel({
    htmlFor,
    label,
    required,
    size,
    hidden,
    id,
}: {
    htmlFor?: string;
    label: string;
    required?: boolean;
    size: FieldSize;
    hidden?: boolean;
    id?: string;
}) {
    return (
        <label htmlFor={htmlFor} id={id} className={labelClass(size, hidden)}>
            {label}
            {required ? (
                <span aria-hidden="true" className="ml-0.5 text-ink-brand">
                    *
                </span>
            ) : null}
        </label>
    );
}

function FieldMessages({
    hint,
    hintId,
    error,
    errorId,
}: {
    hint?: ReactNode;
    hintId?: string;
    error?: string;
    errorId?: string;
}) {
    return (
        <>
            {error ? (
                <p id={errorId} className="text-xs/4 font-medium text-ink-brand">
                    {error}
                </p>
            ) : null}
            {hint ? (
                <p id={hintId} className="text-xs/4 font-medium text-ink-muted">
                    {hint}
                </p>
            ) : null}
        </>
    );
}

function wrapperClass(size: FieldSize, extra = ''): string {
    return [`flex flex-col ${size === 'sm' ? 'gap-1.5' : 'gap-2'}`, extra].filter(Boolean).join(' ');
}

export type TextFieldProps = BaseFieldProps &
    Omit<InputHTMLAttributes<HTMLInputElement>, 'name' | 'id' | 'size' | 'required' | 'className' | 'children'>;

export function TextField({
    label,
    name,
    error,
    hint,
    required,
    size = 'md',
    hideLabel,
    className,
    type = 'text',
    ...input
}: TextFieldProps) {
    const { id, hintId, errorId, describedBy } = useFieldIds(hint, error);
    return (
        <div className={wrapperClass(size, className)}>
            <FieldLabel htmlFor={id} label={label} required={required} size={size} hidden={hideLabel} />
            <input
                {...input}
                id={id}
                name={name}
                type={type}
                required={required}
                aria-invalid={error ? true : undefined}
                aria-describedby={describedBy}
                className={boxClass(size, error)}
            />
            <FieldMessages hint={hint} hintId={hintId} error={error} errorId={errorId} />
        </div>
    );
}

export type NumberFieldProps = Omit<TextFieldProps, 'type' | 'inputMode' | 'step'>;

export function NumberField(props: NumberFieldProps) {
    return <TextField {...props} type="text" inputMode="numeric" autoComplete="off" />;
}

export type TextAreaProps = BaseFieldProps &
    Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'name' | 'id' | 'required' | 'className' | 'children'> & {
        showCount?: boolean;
    };

export function TextArea({
    label,
    name,
    error,
    hint,
    required,
    size = 'md',
    hideLabel,
    className,
    showCount,
    rows = 4,
    ...textarea
}: TextAreaProps) {
    const { id, hintId, errorId, describedBy } = useFieldIds(hint, error);
    const length = typeof textarea.value === 'string' ? textarea.value.length : 0;
    return (
        <div className={wrapperClass(size, className)}>
            <FieldLabel htmlFor={id} label={label} required={required} size={size} hidden={hideLabel} />
            <textarea
                {...textarea}
                id={id}
                name={name}
                rows={rows}
                required={required}
                aria-invalid={error ? true : undefined}
                aria-describedby={describedBy}
                className={boxClass(size, error, 'resize-y')}
            />
            <FieldMessages hint={hint} hintId={hintId} error={error} errorId={errorId} />
            {showCount && textarea.maxLength ? (
                <p className="text-xs/4 font-medium text-ink-muted">
                    {length.toLocaleString('vi-VN')} / {textarea.maxLength.toLocaleString('vi-VN')} ký tự
                </p>
            ) : null}
        </div>
    );
}

export type SelectOption = { value: string; label: string; disabled?: boolean };

export type SelectFieldProps = BaseFieldProps &
    Omit<SelectHTMLAttributes<HTMLSelectElement>, 'name' | 'id' | 'size' | 'required' | 'className' | 'children'> & {
        options: SelectOption[];
        placeholder?: string;
    };

export function SelectField({
    label,
    name,
    error,
    hint,
    required,
    size = 'md',
    hideLabel,
    className,
    options,
    placeholder,
    ...select
}: SelectFieldProps) {
    const { id, hintId, errorId, describedBy } = useFieldIds(hint, error);
    return (
        <div className={wrapperClass(size, className)}>
            <FieldLabel htmlFor={id} label={label} required={required} size={size} hidden={hideLabel} />
            <select
                {...select}
                id={id}
                name={name}
                required={required}
                aria-invalid={error ? true : undefined}
                aria-describedby={describedBy}
                className={boxClass(size, error, 'cursor-pointer pr-10')}
            >
                {placeholder !== undefined ? <option value="">{placeholder}</option> : null}
                {options.map((option) => (
                    <option key={option.value} value={option.value} disabled={option.disabled}>
                        {option.label}
                    </option>
                ))}
            </select>
            <FieldMessages hint={hint} hintId={hintId} error={error} errorId={errorId} />
        </div>
    );
}

export type ToggleProps = {
    label: string;
    checked: boolean;
    onChange: (next: boolean) => void;
    description?: ReactNode;
    disabled?: boolean;
    pending?: boolean;
    hideLabel?: boolean;
    className?: string;
};

export function Toggle({
    label,
    checked,
    onChange,
    description,
    disabled,
    pending,
    hideLabel,
    className = '',
}: ToggleProps) {
    const id = useId();
    const labelId = `${id}-label`;
    const descriptionId = description ? `${id}-description` : undefined;
    return (
        <div className={`flex items-center justify-between gap-4 ${className}`.trim()}>
            <span className={hideLabel ? 'sr-only' : 'flex flex-col gap-0.5'}>
                <span id={labelId} className={hideLabel ? undefined : 'text-sm/5 font-semibold text-ink'}>
                    {label}
                </span>
                {description ? (
                    <span id={descriptionId} className={hideLabel ? undefined : 'text-xs/4 font-medium text-ink-muted'}>
                        {description}
                    </span>
                ) : null}
            </span>
            <button
                type="button"
                role="switch"
                aria-checked={checked}
                aria-labelledby={labelId}
                aria-describedby={descriptionId}
                aria-busy={pending ? true : undefined}
                disabled={disabled || pending}
                onClick={() => onChange(!checked)}
                className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full px-[3px] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-50 ${
                    checked ? 'bg-brand' : 'border border-line-input bg-muted'
                }`}
            >
                <span
                    aria-hidden="true"
                    className={`size-[18px] rounded-full bg-surface shadow-[0_1px_2px_rgba(0,0,0,0.2)] transition-transform motion-reduce:transition-none ${
                        checked ? 'translate-x-5' : 'translate-x-0'
                    }`}
                />
            </button>
        </div>
    );
}

export type CheckboxFieldProps = Omit<BaseFieldProps, 'size' | 'hideLabel'> &
    Omit<
        InputHTMLAttributes<HTMLInputElement>,
        'name' | 'id' | 'type' | 'size' | 'required' | 'className' | 'children'
    >;

export function CheckboxField({ label, name, error, hint, required, className, ...input }: CheckboxFieldProps) {
    const { id, hintId, errorId, describedBy } = useFieldIds(hint, error);
    return (
        <div className={['flex flex-col gap-1', className].filter(Boolean).join(' ')}>
            <div className="flex items-center gap-3">
                <input
                    {...input}
                    id={id}
                    name={name}
                    type="checkbox"
                    required={required}
                    aria-invalid={error ? true : undefined}
                    aria-describedby={describedBy}
                    className="size-5 shrink-0 cursor-pointer rounded accent-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                />
                <FieldLabel htmlFor={id} label={label} required={required} size="md" />
            </div>
            <FieldMessages hint={hint} hintId={hintId} error={error} errorId={errorId} />
        </div>
    );
}
