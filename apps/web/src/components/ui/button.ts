// Shared button and link-button class names matching the Figma Button component (pill, bronze primary)
export type ButtonVariant = 'primary' | 'secondary' | 'ghost';
export type ButtonSize = 'sm' | 'md' | 'lg';

const base =
    'inline-flex items-center justify-center gap-2 rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-60';

const variants: Record<ButtonVariant, string> = {
    primary: 'bg-brand text-ink-inverse hover:bg-brand-hover',
    secondary: 'border border-line-strong bg-surface text-ink hover:bg-muted',
    ghost: 'text-ink-brand hover:text-brand-hover',
};

const sizes: Record<ButtonSize, string> = {
    sm: 'px-4 py-1.5 text-sm font-semibold',
    md: 'px-6 py-3 text-sm font-semibold',
    lg: 'px-8 py-4 text-lg/[26px] font-semibold',
};

export function buttonClasses(variant: ButtonVariant = 'primary', size: ButtonSize = 'md', extra = ''): string {
    return [base, variants[variant], sizes[size], extra].filter(Boolean).join(' ');
}
