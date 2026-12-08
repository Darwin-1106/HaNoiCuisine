// Admin dishes list: name search, paging, links to edit each dish and to its public page
import Link from 'next/link';
import type { ReactNode } from 'react';
import { adminButton, iconButtonClass } from '@/components/admin/button';
import { DataCell, DataRow, DataTable, PrimaryCell, TableFooter } from '@/components/admin/data-table';
import { TextField } from '@/components/admin/fields';
import { rangeSummary } from '@/components/admin/format';
import { AdminIcon } from '@/components/admin/icons';
import { AdminPageHeader } from '@/components/admin/layout-blocks';
import { adminMetadata } from '@/components/admin/metadata';
import { getAdminDishes, orSignIn } from '@/lib/api/admin';
import { getPage, getText, type SearchParams } from '@/lib/search-params';

export const dynamic = 'force-dynamic';

export const metadata = adminMetadata('Món ăn', 'Quản lý món ăn, mùa ngon và tag.');

const PAGE_SIZE = 20;
const BASE_PATH = '/admin/mon-an';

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

export default async function AdminDishesPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
    const params = await searchParams;
    const q = getText(params, 'q', 100);
    const page = getPage(params);
    const dishes = orSignIn(await getAdminDishes({ page, limit: PAGE_SIZE, q }), currentPath(q, page));
    const pastEnd = dishes.items.length === 0 && dishes.total > 0;

    let emptyMessage: ReactNode = 'Chưa có món nào.';
    if (pastEnd) {
        emptyMessage = (
            <>
                Trang này không còn món.{' '}
                <Link href={currentPath(q, 1)} className="font-semibold text-ink-brand underline">
                    Về trang đầu
                </Link>
            </>
        );
    } else if (q) {
        emptyMessage = `Không tìm thấy món nào có tên chứa “${q}”.`;
    }

    return (
        <>
            <AdminPageHeader
                title="Món ăn"
                description="Mùa ngon và tag được chỉnh trong trang sửa món."
                action={{ href: `${BASE_PATH}/moi`, label: 'Thêm món' }}
            />
            <form
                role="search"
                aria-label="Tìm món ăn"
                action={BASE_PATH}
                method="get"
                className="flex flex-col gap-3 sm:flex-row sm:items-center"
            >
                <TextField
                    label="Tìm theo tên món"
                    hideLabel
                    name="q"
                    type="search"
                    size="sm"
                    maxLength={100}
                    placeholder="Tìm theo tên món..."
                    defaultValue={q ?? ''}
                    className="w-full sm:w-80"
                />
                <div className="flex items-center gap-3">
                    <button type="submit" className={adminButton('secondary')}>
                        Tìm
                    </button>
                    {q ? (
                        <Link href={BASE_PATH} className={adminButton('ghost')}>
                            Xoá tìm kiếm
                        </Link>
                    ) : null}
                </div>
            </form>
            <DataTable
                caption={q ? `Món ăn có tên chứa “${q}”, trang ${page}` : `Danh sách món ăn, trang ${page}`}
                columns={[{ label: 'Món' }, { label: 'Trang công khai' }, { label: 'Thao tác', srOnly: true }]}
                isEmpty={dishes.items.length === 0}
                emptyMessage={emptyMessage}
                footer={
                    <TableFooter
                        summary={rangeSummary(dishes.page, dishes.limit, dishes.items.length, dishes.total, 'món')}
                        page={dishes.page}
                        total={dishes.total}
                        limit={dishes.limit}
                        basePath={BASE_PATH}
                        query={{ q }}
                    />
                }
            >
                {dishes.items.map((dish) => {
                    const publicPath = `/mon-an/${encodeURIComponent(dish.slug)}`;
                    return (
                        <DataRow key={dish.id}>
                            <PrimaryCell
                                title={dish.name}
                                subtitle={publicPath}
                                href={`${BASE_PATH}/${dish.id}`}
                                image={{ src: dish.image }}
                            />
                            <DataCell>
                                <Link href={publicPath} className="font-medium text-ink-brand hover:underline">
                                    Xem <span className="sr-only">{dish.name} trên trang công khai</span>
                                </Link>
                            </DataCell>
                            <DataCell className="w-16">
                                <Link href={`${BASE_PATH}/${dish.id}`} className={iconButtonClass}>
                                    <AdminIcon name="pencil" className="size-[18px]" />
                                    <span className="sr-only">Sửa món {dish.name}</span>
                                </Link>
                            </DataCell>
                        </DataRow>
                    );
                })}
            </DataTable>
        </>
    );
}
