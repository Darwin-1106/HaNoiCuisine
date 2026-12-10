// Accessible admin data table pieces: captioned table, header row, body rows, cells, empty row and footer
import Link from 'next/link';
import type { ReactNode } from 'react';
import { FoodImage } from '@/components/ui/food-image';
import { PaginationNav } from '@/components/ui/pagination';
import { initials } from './format';
import { AdminIcon } from './icons';

const PAGINATION_LABELS = { nav: 'Phân trang', previous: 'Trước', next: 'Sau' };

export type DataColumn = { label: string; className?: string; srOnly?: boolean };

export type DataTableProps = {
    caption: string;
    showCaption?: boolean;
    columns: DataColumn[];
    isEmpty?: boolean;
    emptyMessage?: ReactNode;
    hideHeader?: boolean;
    children?: ReactNode;
    footer?: ReactNode;
};

export function DataTable({
    caption,
    showCaption = false,
    columns,
    isEmpty = false,
    emptyMessage = 'Chưa có dữ liệu.',
    hideHeader = false,
    children,
    footer,
}: DataTableProps) {
    return (
        <div className="overflow-hidden rounded-2xl border border-line bg-surface">
            <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] border-collapse text-left">
                    <caption
                        className={
                            showCaption ? 'px-6 pt-4 pb-2 text-left text-sm/5 font-semibold text-ink' : 'sr-only'
                        }
                    >
                        {caption}
                    </caption>
                    <thead className={hideHeader ? 'sr-only' : 'bg-muted'}>
                        <tr>
                            {columns.map((column, index) => (
                                <th
                                    key={`${column.label}-${index}`}
                                    scope="col"
                                    className={`px-4 py-3 text-eyebrow font-medium text-ink-muted uppercase first:pl-6 last:pr-6 ${column.className ?? ''}`.trim()}
                                >
                                    {column.srOnly ? <span className="sr-only">{column.label}</span> : column.label}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {isEmpty ? (
                            <tr>
                                <td
                                    colSpan={columns.length}
                                    className="px-6 py-12 text-center text-sm/[22px] text-ink-muted"
                                >
                                    {emptyMessage}
                                </td>
                            </tr>
                        ) : (
                            children
                        )}
                    </tbody>
                </table>
            </div>
            {footer}
        </div>
    );
}

export function DataRow({ children }: { children: ReactNode }) {
    return <tr className="border-t border-line align-middle">{children}</tr>;
}

export function DataCell({ children, className = '' }: { children?: ReactNode; className?: string }) {
    return (
        <td className={`px-4 py-3.5 text-sm/[22px] text-ink-secondary first:pl-6 last:pr-6 ${className}`.trim()}>
            {children}
        </td>
    );
}

export function PrimaryCell({
    title,
    subtitle,
    href,
    image,
}: {
    title: string;
    subtitle?: string;
    href?: string;
    image?: { src: string | null };
}) {
    return (
        <td className="px-4 py-3.5 first:pl-6">
            <div className="flex min-w-0 items-center gap-3">
                {image ? (
                    <FoodImage src={image.src} alt={title} sizes="48px" className="size-12 shrink-0 rounded-[10px]" />
                ) : null}
                <div className="flex min-w-0 flex-col gap-0.5">
                    {href ? (
                        <Link
                            href={href}
                            className="truncate text-sm/5 font-semibold text-ink hover:text-ink-brand hover:underline focus-visible:outline-2 focus-visible:outline-brand"
                        >
                            {title}
                        </Link>
                    ) : (
                        <span className="truncate text-sm/5 font-semibold text-ink">{title}</span>
                    )}
                    {subtitle ? (
                        <span className="truncate text-xs/4 font-medium text-ink-muted">{subtitle}</span>
                    ) : null}
                </div>
            </div>
        </td>
    );
}

export function Avatar({ name }: { name: string }) {
    return (
        <span
            aria-hidden="true"
            className="flex size-9 shrink-0 items-center justify-center rounded-full bg-accent-subtle text-sm font-semibold text-ink-brand"
        >
            {initials(name)}
        </span>
    );
}

export function PersonCell({ name }: { name: string }) {
    return (
        <td className="px-4 py-3.5 first:pl-6">
            <div className="flex items-center gap-2.5">
                <Avatar name={name} />
                <span className="text-sm/5 font-semibold text-ink">{name}</span>
            </div>
        </td>
    );
}

export function RatingValue({ value }: { value: number | null }) {
    const label = value === null ? 'Chưa có đánh giá' : `${value.toLocaleString('vi-VN')} trên 5 sao`;
    return (
        <span role="img" aria-label={label} className="inline-flex items-center gap-1">
            <AdminIcon name="star" className="size-3.5 text-rating" />
            <span aria-hidden="true" className="text-sm font-semibold text-ink">
                {value === null ? '—' : value.toLocaleString('vi-VN')}
            </span>
        </span>
    );
}

export function TableFooter({
    summary,
    page,
    total,
    limit,
    basePath,
    query,
}: {
    summary: string;
    page: number;
    total: number;
    limit: number;
    basePath: string;
    query?: Record<string, string | undefined>;
}) {
    return (
        <div className="flex flex-col gap-3 border-t border-line px-6 py-3.5 sm:flex-row sm:items-center sm:justify-between [&_nav]:mt-0">
            <p className="text-sm/[22px] text-ink-muted">{summary}</p>
            <PaginationNav
                page={page}
                total={total}
                limit={limit}
                basePath={basePath}
                query={query}
                labels={PAGINATION_LABELS}
            />
        </div>
    );
}
