// Dashboard stat card: label, icon tile and a large number read from a real API total
import Link from 'next/link';
import type { ReactNode } from 'react';
import { AdminIcon, type AdminIconName } from './icons';

export type StatCardProps = {
    label: string;
    value: number;
    icon: AdminIconName;
    href?: string;
    hint?: ReactNode;
};

export function StatCard({ label, value, icon, href, hint }: StatCardProps) {
    const content = (
        <>
            <div className="flex items-center justify-between gap-3">
                <span className="text-sm/5 font-medium text-ink-secondary">{label}</span>
                <span className="flex size-9 items-center justify-center rounded-[10px] bg-brand-subtle text-ink-brand">
                    <AdminIcon name={icon} />
                </span>
            </div>
            <span className="font-serif text-heading-s text-ink">{value.toLocaleString('vi-VN')}</span>
            {hint ? <span className="text-xs/4 font-medium text-ink-muted">{hint}</span> : null}
        </>
    );
    const box = 'flex flex-col gap-2 rounded-2xl border border-line bg-surface p-6';
    if (href) {
        return (
            <Link
                href={href}
                className={`${box} transition-colors hover:border-line-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand`}
            >
                {content}
            </Link>
        );
    }
    return <div className={box}>{content}</div>;
}
