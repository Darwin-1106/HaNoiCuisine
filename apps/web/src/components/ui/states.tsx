// Empty and error message blocks used when a list has no results or data could not be loaded
import type { ReactNode } from 'react';

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
    return (
        <div className="rounded-3xl border border-dashed border-line-strong px-6 py-14 text-center">
            <p className="font-serif text-title text-ink">{title}</p>
            {children ? <div className="mt-2 text-sm text-ink-secondary">{children}</div> : null}
        </div>
    );
}

export function ErrorState({ title = 'Không tải được dữ liệu', children }: { title?: string; children?: ReactNode }) {
    return (
        <div role="alert" className="rounded-3xl border border-line bg-surface px-6 py-14 text-center">
            <p className="font-serif text-title text-ink">{title}</p>
            <div className="mt-2 text-sm text-ink-secondary">
                {children ?? 'Máy chủ đang bận hoặc tạm thời không truy cập được. Vui lòng thử lại sau.'}
            </div>
        </div>
    );
}
