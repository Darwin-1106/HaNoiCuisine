// Inline notice for admin pages and forms: success and info are announced politely, errors as alerts
import type { ReactNode } from 'react';
import { AdminIcon } from './icons';

export type NoticeTone = 'success' | 'error' | 'info';

const tones: Record<NoticeTone, string> = {
    success: 'bg-success-subtle text-ink-success',
    error: 'bg-brand-subtle text-ink-brand',
    info: 'bg-brand-subtle text-ink-brand',
};

export function Notice({
    tone,
    children,
    className = '',
}: {
    tone: NoticeTone;
    children: ReactNode;
    className?: string;
}) {
    return (
        <div
            role={tone === 'error' ? 'alert' : 'status'}
            className={`flex items-start gap-2.5 rounded-xl px-4 py-3 text-sm/5 font-medium ${tones[tone]} ${className}`.trim()}
        >
            <AdminIcon name={tone === 'success' ? 'check' : 'alert'} className="mt-px size-4" />
            <div className="min-w-0 flex-1">{children}</div>
        </div>
    );
}
