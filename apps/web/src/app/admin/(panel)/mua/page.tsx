// Admin seasons: every season with its dish count, plus a side form to add a season or rename the selected one
import Link from 'next/link';
import { iconButtonClass } from '@/components/admin/button';
import { DataCell, DataRow, DataTable } from '@/components/admin/data-table';
import { AdminIcon } from '@/components/admin/icons';
import { AdminPageHeader } from '@/components/admin/layout-blocks';
import { adminMetadata } from '@/components/admin/metadata';
import { getAdminSeasons, orSignIn } from '@/lib/api/admin';
import { getPositiveInt, type SearchParams } from '@/lib/search-params';
import { NameSlugForm } from '../tag/name-slug-form';
import { listPath } from '../tag/search-box';

export const dynamic = 'force-dynamic';

export const metadata = adminMetadata('Mùa', 'Quản lý các mùa dùng để gợi ý món theo mùa.');

const BASE_PATH = '/admin/mua';

export default async function AdminSeasonsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
    const editId = getPositiveInt(await searchParams, 'sua', 2_147_483_647);
    const seasons = orSignIn(await getAdminSeasons(), listPath(BASE_PATH, { sua: editId }));
    const editing = seasons.find((season) => season.id === editId) ?? null;

    return (
        <>
            <AdminPageHeader
                title="Mùa"
                description="Dùng cho mục Món theo mùa. Gắn món vào mùa trong trang sửa món."
            />
            <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
                <div className="flex min-w-0 flex-1 flex-col gap-4">
                    <DataTable
                        caption="Danh sách mùa"
                        columns={[
                            { label: 'Tên mùa' },
                            { label: 'Slug' },
                            { label: 'Số món' },
                            { label: 'Thao tác', srOnly: true },
                        ]}
                        isEmpty={seasons.length === 0}
                        emptyMessage="Chưa có mùa nào. Thêm mùa đầu tiên ở khung bên cạnh."
                    >
                        {seasons.map((season) => (
                            <DataRow key={season.id}>
                                <DataCell className="font-semibold text-ink">{season.name}</DataCell>
                                <DataCell>{season.slug}</DataCell>
                                <DataCell className="whitespace-nowrap">
                                    {season.dishCount.toLocaleString('vi-VN')} món
                                </DataCell>
                                <DataCell className="w-16">
                                    <Link
                                        href={listPath(BASE_PATH, { sua: season.id })}
                                        aria-current={editing?.id === season.id ? 'true' : undefined}
                                        className={`${iconButtonClass} aria-[current=true]:border-line-brand aria-[current=true]:bg-brand-subtle`}
                                    >
                                        <AdminIcon name="pencil" className="size-[18px]" />
                                        <span className="sr-only">Sửa mùa {season.name}</span>
                                    </Link>
                                </DataCell>
                            </DataRow>
                        ))}
                    </DataTable>
                </div>
                <NameSlugForm
                    key={editing ? editing.id : 'new'}
                    endpoint="/admin/seasons"
                    noun="mùa"
                    nameMax={50}
                    slugMax={50}
                    namePlaceholder="Xuân"
                    slugPlaceholder="xuan"
                    editing={editing ? { id: editing.id, name: editing.name, slug: editing.slug } : null}
                    cancelHref={BASE_PATH}
                    footnote="Mùa không xoá được, chỉ đổi tên hoặc slug."
                />
            </div>
        </>
    );
}
