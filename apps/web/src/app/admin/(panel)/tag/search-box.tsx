// GET search form for admin lists: labelled query box, submit button and a link that clears the search
import { Search } from 'lucide-react';
import Link from 'next/link';
import { adminButton } from '@/components/admin/button';

export type SearchBoxProps = { action: string; label: string; placeholder: string; query?: string };

export function SearchBox({ action, label, placeholder, query }: SearchBoxProps) {
    return (
        <form role="search" action={action} method="get" className="flex flex-wrap items-center gap-3">
            <label htmlFor={`${action}-q`} className="sr-only">
                {label}
            </label>
            <div className="flex min-h-11 w-full items-center gap-2 rounded-[10px] border border-line-input bg-surface px-3.5 focus-within:border-line-brand focus-within:outline-2 focus-within:outline-line-brand sm:w-80">
                <Search aria-hidden="true" className="size-[18px] shrink-0 text-ink-muted" />
                <input
                    id={`${action}-q`}
                    type="search"
                    name="q"
                    defaultValue={query ?? ''}
                    placeholder={placeholder}
                    maxLength={100}
                    autoComplete="off"
                    className="min-w-0 flex-1 bg-transparent py-2.5 text-sm/[22px] text-ink placeholder:text-ink-muted focus:outline-none"
                />
            </div>
            <button type="submit" className={adminButton('secondary')}>
                Tìm
            </button>
            {query ? (
                <Link href={action} className={adminButton('ghost')}>
                    Xoá tìm kiếm
                </Link>
            ) : null}
        </form>
    );
}

export function listPath(basePath: string, params: Record<string, string | number | undefined>): string {
    const search = new URLSearchParams();
    for (const [key, value] of Object.entries(params)) {
        if (value !== undefined && value !== '' && !(key === 'page' && value === 1)) {
            search.set(key, String(value));
        }
    }
    const query = search.toString();
    return query ? `${basePath}?${query}` : basePath;
}
