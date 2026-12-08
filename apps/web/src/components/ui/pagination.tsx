// Link-based pagination that keeps the current filters in the query string
import Link from 'next/link';

type PaginationProps = {
    page: number;
    total: number;
    limit: number;
    basePath: string;
    query?: Record<string, string | undefined>;
};

function pageHref(basePath: string, query: Record<string, string | undefined>, page: number): string {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(query)) {
        if (value && key !== 'page') {
            params.set(key, value);
        }
    }
    if (page > 1) {
        params.set('page', String(page));
    }
    const search = params.toString();
    return search ? `${basePath}?${search}` : basePath;
}

export function Pagination({ page, total, limit, basePath, query = {} }: PaginationProps) {
    const totalPages = Math.max(1, Math.ceil(total / limit));
    if (totalPages <= 1) {
        return null;
    }
    const pages = Array.from({ length: totalPages }, (_, index) => index + 1);
    const linkClass = 'inline-flex min-w-9 items-center justify-center rounded-full px-3 py-1.5 text-sm';

    return (
        <nav aria-label="Phân trang" className="mt-10 flex items-center justify-center gap-1">
            {page > 1 ? (
                <Link
                    href={pageHref(basePath, query, page - 1)}
                    className={`${linkClass} text-ink-secondary hover:bg-muted`}
                    rel="prev"
                >
                    Trước
                </Link>
            ) : null}
            {pages.map((value) => (
                <Link
                    key={value}
                    href={pageHref(basePath, query, value)}
                    aria-current={value === page ? 'page' : undefined}
                    className={`${linkClass} text-ink-secondary hover:bg-muted aria-[current=page]:bg-brand aria-[current=page]:text-ink-inverse`}
                >
                    {value}
                </Link>
            ))}
            {page < totalPages ? (
                <Link
                    href={pageHref(basePath, query, page + 1)}
                    className={`${linkClass} text-ink-secondary hover:bg-muted`}
                    rel="next"
                >
                    Sau
                </Link>
            ) : null}
        </nav>
    );
}
