// Admin itineraries list: title search, paged table with stop counts and links to the edit form
import Link from 'next/link';
import type { ReactNode } from 'react';
import { adminButton, iconButtonClass } from '@/components/admin/button';
import { DataCell, DataRow, DataTable, PrimaryCell, TableFooter } from '@/components/admin/data-table';
import { rangeSummary } from '@/components/admin/format';
import { AdminIcon } from '@/components/admin/icons';
import { AdminPageHeader } from '@/components/admin/layout-blocks';
import { adminMetadata } from '@/components/admin/metadata';
import { getAdminItineraries, orSignIn } from '@/lib/api/admin';
import { getPage, getText, type SearchParams } from '@/lib/search-params';

export const dynamic = 'force-dynamic';

export const metadata = adminMetadata('Lộ trình', 'Quản lý lộ trình ăn uống và các điểm dừng.');

const BASE_PATH = '/admin/lo-trinh';
const PAGE_SIZE = 20;

function currentPath(q: string | undefined, page: number): string {
    const params = new URLSearchParams();
    if (q) {
        params.set('q', q);
    }
    if (page > 1) {
        params.set('page', String(page));
    }
    const search = params.toString();
    return search ? `${BASE_PATH}?${search}` : BASE_PATH;
}

export default async function AdminItinerariesPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
    const params = await searchParams;
    const q = getText(params, 'q', 100);
    const page = getPage(params);
    const itineraries = orSignIn(await getAdminItineraries({ q, page, limit: PAGE_SIZE }), currentPath(q, page));
    const pastEnd = itineraries.items.length === 0 && itineraries.total > 0;

    let emptyMessage: ReactNode = 'Chưa có lộ trình nào.';
    if (pastEnd) {
        emptyMessage = (
            <>
                Trang này không còn lộ trình.{' '}
                <Link href={currentPath(q, 1)} className="font-semibold text-ink-brand underline">
                    Về trang đầu
                </Link>
            </>
        );
    } else if (q) {
        emptyMessage = `Không có lộ trình nào khớp “${q}”.`;
    }

    return (
        <>
            <AdminPageHeader title="Lộ trình" action={{ href: `${BASE_PATH}/moi`, label: 'Tạo lộ trình' }} />
            <form role="search" action={BASE_PATH} className="flex flex-wrap items-center gap-3">
                <label htmlFor="itinerary-search" className="sr-only">
                    Tìm lộ trình theo tiêu đề
                </label>
                <div className="flex h-11 w-full items-center gap-2 rounded-[10px] border border-line-strong bg-surface px-3.5 focus-within:border-line-brand focus-within:outline-2 focus-within:outline-line-brand sm:w-80">
                    <svg
                        aria-hidden="true"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        className="size-[18px] shrink-0 text-ink-muted"
                    >
                        <circle cx="11" cy="11" r="8" />
                        <path d="m21 21-4.3-4.3" />
                    </svg>
                    <input
                        id="itinerary-search"
                        type="search"
                        name="q"
                        defaultValue={q}
                        maxLength={100}
                        placeholder="Tìm theo tiêu đề..."
                        className="min-w-0 flex-1 bg-transparent text-sm/[22px] text-ink placeholder:text-ink-muted focus:outline-none"
                    />
                </div>
                <button type="submit" className={adminButton('secondary')}>
                    Tìm
                </button>
                {q ? (
                    <Link href={BASE_PATH} className={adminButton('ghost')}>
                        Xoá tìm kiếm
                    </Link>
                ) : null}
            </form>
            <DataTable
                caption={q ? `Lộ trình khớp “${q}”, trang ${page}` : `Danh sách lộ trình, trang ${page}`}
                columns={[
                    { label: 'Lộ trình' },
                    { label: 'Điểm dừng', className: 'w-32' },
                    { label: 'Thao tác', srOnly: true, className: 'w-20' },
                ]}
                isEmpty={itineraries.items.length === 0}
                emptyMessage={emptyMessage}
                footer={
                    <TableFooter
                        summary={rangeSummary(
                            itineraries.page,
                            itineraries.limit,
                            itineraries.items.length,
                            itineraries.total,
                            'lộ trình',
                        )}
                        page={itineraries.page}
                        total={itineraries.total}
                        limit={itineraries.limit}
                        basePath={BASE_PATH}
                        query={{ q }}
                    />
                }
            >
                {itineraries.items.map((itinerary) => (
                    <DataRow key={itinerary.id}>
                        <PrimaryCell
                            title={itinerary.title}
                            subtitle={`/lo-trinh/${itinerary.slug}`}
                            href={`${BASE_PATH}/${itinerary.id}`}
                        />
                        <DataCell className="whitespace-nowrap">
                            {itinerary.stopCount > 0 ? (
                                `${itinerary.stopCount} điểm`
                            ) : (
                                <span className="text-ink-muted">Chưa có điểm</span>
                            )}
                        </DataCell>
                        <DataCell>
                            <Link
                                href={`${BASE_PATH}/${itinerary.id}`}
                                aria-label={`Sửa lộ trình ${itinerary.title}`}
                                className={iconButtonClass}
                            >
                                <AdminIcon name="pencil" className="size-[18px]" />
                            </Link>
                        </DataCell>
                    </DataRow>
                ))}
            </DataTable>
        </>
    );
}
