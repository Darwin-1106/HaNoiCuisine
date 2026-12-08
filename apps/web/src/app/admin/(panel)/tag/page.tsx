// Admin tags: searchable paged list with usage counts, plus a side form to add a tag or rename the selected one
import Link from 'next/link';
import type { ReactNode } from 'react';
import { iconButtonClass } from '@/components/admin/button';
import { DataCell, DataRow, DataTable, TableFooter } from '@/components/admin/data-table';
import { rangeSummary } from '@/components/admin/format';
import { AdminIcon } from '@/components/admin/icons';
import { AdminPageHeader } from '@/components/admin/layout-blocks';
import { adminMetadata } from '@/components/admin/metadata';
import { getAdminTags, orSignIn } from '@/lib/api/admin';
import type { AdminTagListItem } from '@/lib/api/admin-types';
import { getPage, getPositiveInt, getText, type SearchParams } from '@/lib/search-params';
import { NameSlugForm } from './name-slug-form';
import { listPath, SearchBox } from './search-box';

export const dynamic = 'force-dynamic';

export const metadata = adminMetadata('Tag', 'Quản lý tag dùng chung cho quán và món.');

const BASE_PATH = '/admin/tag';
const PAGE_SIZE = 20;

function usage(tag: AdminTagListItem): string {
    const parts = [
        tag.restaurantCount > 0 ? `${tag.restaurantCount.toLocaleString('vi-VN')} quán` : null,
        tag.dishCount > 0 ? `${tag.dishCount.toLocaleString('vi-VN')} món` : null,
    ].filter(Boolean);
    return parts.length > 0 ? parts.join(' · ') : '0';
}

export default async function AdminTagsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
    const params = await searchParams;
    const q = getText(params, 'q', 100);
    const page = getPage(params);
    const editId = getPositiveInt(params, 'sua', 2_147_483_647);
    const tags = orSignIn(
        await getAdminTags({ q, page, limit: PAGE_SIZE }),
        listPath(BASE_PATH, { q, page, sua: editId }),
    );
    const editing = tags.items.find((tag) => tag.id === editId) ?? null;
    const listHref = listPath(BASE_PATH, { q, page });
    const pastEnd = tags.items.length === 0 && tags.total > 0;

    let emptyMessage: ReactNode = 'Chưa có tag nào. Thêm tag đầu tiên ở khung bên cạnh.';
    if (pastEnd) {
        emptyMessage = (
            <>
                Trang này không còn tag.{' '}
                <Link href={listPath(BASE_PATH, { q })} className="font-semibold text-ink-brand underline">
                    Về trang đầu
                </Link>
            </>
        );
    } else if (q) {
        emptyMessage = `Không có tag nào khớp “${q}”.`;
    }

    return (
        <>
            <AdminPageHeader title="Tag" description="Dùng chung cho quán và món." />
            <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
                <div className="flex min-w-0 flex-1 flex-col gap-4">
                    <SearchBox
                        action={BASE_PATH}
                        label="Tìm tag theo tên"
                        placeholder="Tìm theo tên tag..."
                        query={q}
                    />
                    <DataTable
                        caption={q ? `Tag khớp “${q}”, trang ${page}` : `Danh sách tag, trang ${page}`}
                        columns={[
                            { label: 'Tên tag' },
                            { label: 'Slug' },
                            { label: 'Đang dùng' },
                            { label: 'Thao tác', srOnly: true },
                        ]}
                        isEmpty={tags.items.length === 0}
                        emptyMessage={emptyMessage}
                        footer={
                            <TableFooter
                                summary={rangeSummary(tags.page, tags.limit, tags.items.length, tags.total, 'tag')}
                                page={tags.page}
                                total={tags.total}
                                limit={tags.limit}
                                basePath={BASE_PATH}
                                query={{ q }}
                            />
                        }
                    >
                        {tags.items.map((tag) => (
                            <DataRow key={tag.id}>
                                <DataCell className="font-semibold text-ink">{tag.name}</DataCell>
                                <DataCell>{tag.slug}</DataCell>
                                <DataCell className="whitespace-nowrap">{usage(tag)}</DataCell>
                                <DataCell className="w-16">
                                    <Link
                                        href={listPath(BASE_PATH, { q, page, sua: tag.id })}
                                        aria-current={editing?.id === tag.id ? 'true' : undefined}
                                        className={`${iconButtonClass} aria-[current=true]:border-line-brand aria-[current=true]:bg-brand-subtle`}
                                    >
                                        <AdminIcon name="pencil" className="size-[18px]" />
                                        <span className="sr-only">Sửa tag {tag.name}</span>
                                    </Link>
                                </DataCell>
                            </DataRow>
                        ))}
                    </DataTable>
                </div>
                <NameSlugForm
                    key={editing ? editing.id : 'new'}
                    endpoint="/admin/tags"
                    noun="tag"
                    nameMax={100}
                    slugMax={120}
                    namePlaceholder="Có điều hoà"
                    slugPlaceholder="co-dieu-hoa"
                    editing={editing ? { id: editing.id, name: editing.name, slug: editing.slug } : null}
                    cancelHref={listHref}
                    footnote="Tag không xoá được, chỉ đổi tên hoặc slug."
                />
            </div>
        </>
    );
}
