// Search box for the dish and tag pickers: Enter or the button runs the search, with status and error messages
'use client';

import { adminButton } from '@/components/admin/button';
import { TextField } from '@/components/admin/fields';
import { SignInAgainLink } from './sign-in-link';
import type { AdminSearch } from './use-admin-search';

export type PickerSearchProps = {
    label: string;
    placeholder: string;
    noun: string;
    search: AdminSearch<unknown>;
};

export function PickerSearch({ label, placeholder, noun, search }: PickerSearchProps) {
    const { result, query, setQuery, searching, error, expired } = search;
    const more = result.total > result.items.length;
    return (
        <div className="flex flex-col gap-2">
            <div className="flex items-end gap-2">
                <TextField
                    label={label}
                    name="q"
                    type="search"
                    size="sm"
                    className="flex-1"
                    value={query}
                    maxLength={100}
                    placeholder={placeholder}
                    autoComplete="off"
                    onChange={(event) => setQuery(event.target.value)}
                    onKeyDown={(event) => {
                        if (event.key === 'Enter') {
                            event.preventDefault();
                            void search.search();
                        }
                    }}
                />
                <button
                    type="button"
                    disabled={searching}
                    aria-busy={searching ? true : undefined}
                    onClick={() => void search.search()}
                    className={adminButton('secondary', 'md', 'min-h-11')}
                >
                    {searching ? 'Đang tìm...' : 'Tìm'}
                </button>
            </div>
            {error ? (
                <p role="alert" className="text-xs/4 font-medium text-ink-brand">
                    {error} {expired ? <SignInAgainLink /> : null}
                </p>
            ) : null}
            <p role="status" className="text-xs/4 font-medium text-ink-muted">
                {more
                    ? `Hiển thị ${result.items.length} trong ${result.total} ${noun}, hãy tìm cụ thể hơn.`
                    : `${result.items.length} ${noun}`}
            </p>
        </div>
    );
}
