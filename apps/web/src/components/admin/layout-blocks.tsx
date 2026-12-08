// Admin page building blocks: page header with primary action, form card and the two-column edit layout
import Link from 'next/link';
import type { ReactNode } from 'react';
import { adminButton } from './button';
import { AdminIcon } from './icons';

export type AdminPageHeaderProps = {
    title: string;
    description?: ReactNode;
    action?: { href: string; label: string };
    children?: ReactNode;
};

export function AdminPageHeader({ title, description, action, children }: AdminPageHeaderProps) {
    return (
        <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex min-w-0 flex-col gap-1">
                <h1 id="admin-title" tabIndex={-1} className="font-serif text-heading-s text-ink focus:outline-none">
                    {title}
                </h1>
                {description ? <p className="text-sm/[22px] text-ink-secondary">{description}</p> : null}
            </div>
            {action || children ? (
                <div className="flex flex-wrap items-center gap-3">
                    {children}
                    {action ? (
                        <Link href={action.href} className={adminButton('primary')}>
                            <AdminIcon name="plus" className="size-4" />
                            {action.label}
                        </Link>
                    ) : null}
                </div>
            ) : null}
        </header>
    );
}

export function FormCard({
    title,
    description,
    children,
    className = '',
}: {
    title: string;
    description?: ReactNode;
    children: ReactNode;
    className?: string;
}) {
    return (
        <section
            className={`flex flex-col gap-5 rounded-2xl border border-line bg-surface p-5 md:p-6 ${className}`.trim()}
        >
            <div className="flex flex-col gap-1">
                <h2 className="text-lg/[26px] font-semibold text-ink">{title}</h2>
                {description ? <p className="text-sm/[22px] text-ink-muted">{description}</p> : null}
            </div>
            {children}
        </section>
    );
}

export function EditLayout({ main, side }: { main: ReactNode; side: ReactNode }) {
    return (
        <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
            <div className="flex min-w-0 flex-1 flex-col gap-5">{main}</div>
            <aside aria-label="Thông tin và thao tác" className="flex w-full flex-col gap-5 lg:sticky lg:top-6 lg:w-80">
                {side}
            </aside>
        </div>
    );
}

export function MetaRow({ label, value }: { label: string; value: ReactNode }) {
    return (
        <div className="flex items-center justify-between gap-4 text-sm/[22px]">
            <dt className="text-ink-muted">{label}</dt>
            <dd className="font-medium text-ink">{value}</dd>
        </div>
    );
}
