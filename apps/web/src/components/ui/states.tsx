// Empty and error message blocks used when a list has no results or data could not be loaded
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
    return (
        <div className="rounded-3xl border border-dashed border-line-strong px-6 py-14 text-center">
            <p className="font-serif text-title text-ink">{title}</p>
            {children ? <div className="mt-2 text-sm text-ink-secondary">{children}</div> : null}
        </div>
    );
}

export function ErrorState({ title, children }: { title?: string; children?: ReactNode }) {
    const t = useTranslations('common.errorState');

    return (
        <div role="alert" className="rounded-3xl border border-line bg-surface px-6 py-14 text-center">
            <p className="font-serif text-title text-ink">{title ?? t('title')}</p>
            <div className="mt-2 text-sm text-ink-secondary">{children ?? t('message')}</div>
        </div>
    );
}
