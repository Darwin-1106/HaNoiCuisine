// Admin recipe list: title search, paging, dish, cook time, servings and difficulty per row, link to edit
import { Search } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { adminButton, iconButtonClass } from '@/components/admin/button';
import { DataCell, DataRow, DataTable, PrimaryCell, TableFooter } from '@/components/admin/data-table';
import { rangeSummary } from '@/components/admin/format';
import { AdminIcon } from '@/components/admin/icons';
import { AdminPageHeader } from '@/components/admin/layout-blocks';
import { adminMetadata } from '@/components/admin/metadata';
import { getAdminRecipes, orSignIn } from '@/lib/api/admin';
import { getPage, getText, type SearchParams } from '@/lib/search-params';
import { DifficultyPill } from './difficulty-pill';

export const dynamic = 'force-dynamic';

export const metadata = adminMetadata('Công thức', 'Quản lý công thức nấu các món Hà Nội.');

const PAGE_SIZE = 20;
const BASE_PATH = '/admin/cong-thuc';

function currentPath(page: number, q: string | undefined): string {
    const query = new URLSearchParams();
    if (q) {
        query.set('q', q);
    }
    if (page > 1) {
        query.set('page', String(page));
    }
    const search = query.toString();
    return search ? `${BASE_PATH}?${search}` : BASE_PATH;
}

export default async function AdminRecipesPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
    const params = await searchParams;
    const page = getPage(params);
    const q = getText(params, 'q', 100);
    const recipes = orSignIn(await getAdminRecipes({ page, limit: PAGE_SIZE, q }), currentPath(page, q));
    const pastEnd = recipes.items.length === 0 && recipes.total > 0;

    let emptyMessage: ReactNode = 'Chưa có công thức nào.';
    if (pastEnd) {
        emptyMessage = (
            <>
                Trang này không còn công thức.{' '}
                <Link href={currentPath(1, q)} className="font-semibold text-ink-brand underline">
                    Về trang đầu
                </Link>
            </>
        );
    } else if (q) {
        emptyMessage = `Không có công thức nào khớp “${q}”.`;
    }

    return (
        <>
            <AdminPageHeader
                title="Công thức"
                description="Sắp theo tiêu đề."
                action={{ href: `${BASE_PATH}/moi`, label: 'Thêm công thức' }}
            />
            <form role="search" action={BASE_PATH} method="get" className="flex flex-wrap items-center gap-3">
                <label htmlFor="tim-cong-thuc" className="sr-only">
                    Tìm công thức theo tiêu đề
                </label>
                <div className="relative w-full sm:w-80">
                    <Search
                        aria-hidden="true"
                        className="pointer-events-none absolute top-1/2 left-3.5 size-[18px] -translate-y-1/2 text-ink-muted"
                    />
                    <input
                        id="tim-cong-thuc"
                        type="search"
                        name="q"
                        defaultValue={q}
                        maxLength={100}
                        placeholder="Tìm theo tiêu đề..."
                        className="min-h-11 w-full rounded-[10px] border border-line-strong bg-surface py-2.5 pr-3.5 pl-10 text-sm/[22px] text-ink placeholder:text-ink-muted focus:border-line-brand focus:outline-2 focus:outline-offset-0 focus:outline-line-brand"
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
                caption={q ? `Công thức khớp “${q}”, trang ${page}` : `Danh sách công thức, trang ${page}`}
                columns={[
                    { label: 'Công thức' },
                    { label: 'Món' },
                    { label: 'Thời gian' },
                    { label: 'Khẩu phần' },
                    { label: 'Độ khó' },
                    { label: 'Thao tác', srOnly: true },
                ]}
                isEmpty={recipes.items.length === 0}
                emptyMessage={emptyMessage}
                footer={
                    <TableFooter
                        summary={rangeSummary(
                            recipes.page,
                            recipes.limit,
                            recipes.items.length,
                            recipes.total,
                            'công thức',
                        )}
                        page={recipes.page}
                        total={recipes.total}
                        limit={recipes.limit}
                        basePath={BASE_PATH}
                        query={{ q }}
                    />
                }
            >
                {recipes.items.map((recipe) => (
                    <DataRow key={recipe.id}>
                        <PrimaryCell
                            title={recipe.title}
                            subtitle={`/cong-thuc/${recipe.slug}`}
                            href={`${BASE_PATH}/${recipe.id}`}
                            image={{ src: recipe.image }}
                        />
                        <DataCell>{recipe.dish.name}</DataCell>
                        <DataCell className="whitespace-nowrap">
                            {recipe.cookMinutes === null ? (
                                <span className="text-ink-muted">Chưa rõ</span>
                            ) : (
                                `${recipe.cookMinutes.toLocaleString('vi-VN')} phút`
                            )}
                        </DataCell>
                        <DataCell className="whitespace-nowrap">{recipe.servings} người</DataCell>
                        <DataCell>
                            <DifficultyPill value={recipe.difficulty} />
                        </DataCell>
                        <DataCell className="w-12">
                            <Link href={`${BASE_PATH}/${recipe.id}`} className={iconButtonClass}>
                                <AdminIcon name="pencil" className="size-[18px]" />
                                <span className="sr-only">Sửa {recipe.title}</span>
                            </Link>
                        </DataCell>
                    </DataRow>
                ))}
            </DataTable>
        </>
    );
}
