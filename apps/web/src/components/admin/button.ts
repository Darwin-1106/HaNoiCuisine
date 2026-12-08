// Admin button and link-button class names (pill shape) matching the admin Button component in Figma
export type AdminButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
export type AdminButtonSize = 'md' | 'lg';

const base =
    'inline-flex items-center justify-center gap-2 rounded-full font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-50 aria-disabled:cursor-not-allowed aria-disabled:opacity-50';

const variants: Record<AdminButtonVariant, string> = {
    primary: 'bg-brand text-ink-inverse hover:bg-brand-hover',
    secondary: 'border border-line-strong bg-surface text-ink hover:bg-muted',
    ghost: 'text-ink-brand hover:bg-brand-subtle',
    danger: 'bg-brand text-ink-inverse hover:bg-brand-hover',
};

const sizes: Record<AdminButtonSize, string> = {
    md: 'min-h-11 px-6 py-2.5 text-sm',
    lg: 'min-h-14 px-8 py-4 text-lg',
};

export function adminButton(variant: AdminButtonVariant = 'primary', size: AdminButtonSize = 'md', extra = ''): string {
    return [base, variants[variant], sizes[size], extra].filter(Boolean).join(' ');
}

export const iconButtonClass =
    'inline-flex size-9 shrink-0 items-center justify-center rounded-[10px] border border-line bg-surface text-ink transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-35';
