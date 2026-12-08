// Admin districts: read-only list of the fixed Hà Nội districts with a link to their public restaurant list
import Link from 'next/link';
import { DataCell, DataRow, DataTable } from '@/components/admin/data-table';
import { AdminPageHeader } from '@/components/admin/layout-blocks';
import { adminMetadata } from '@/components/admin/metadata';
import { Notice } from '@/components/admin/notice';
import { getAdminDistricts, orSignIn } from '@/lib/api/admin';

export const dynamic = 'force-dynamic';

export const metadata = adminMetadata('Quận', 'Danh sách quận dùng khi thêm quán.');

export default async function AdminDistrictsPage() {
    const districts = orSignIn(await getAdminDistricts(), '/admin/quan');

    return (
        <>
            <AdminPageHeader title="Quận" description="Chọn quận khi thêm hoặc sửa quán." />
            <Notice tone="info" className="max-w-3xl">
                Danh sách quận cố định, chỉ xem. Không thêm, sửa hay xoá quận tại đây.
            </Notice>
            <div className="max-w-3xl">
                <DataTable
                    caption="Danh sách quận"
                    columns={[{ label: 'Tên quận' }, { label: 'Slug' }, { label: 'Trang công khai' }]}
                    isEmpty={districts.length === 0}
                    emptyMessage="Chưa có quận nào."
                >
                    {districts.map((district) => (
                        <DataRow key={district.id}>
                            <DataCell className="font-semibold text-ink">{district.name}</DataCell>
                            <DataCell>{district.slug}</DataCell>
                            <DataCell>
                                <Link
                                    href={`/quan-an?district=${encodeURIComponent(district.slug)}`}
                                    aria-label={`Xem quán ở ${district.name}`}
                                    className="font-semibold text-ink-brand hover:underline focus-visible:outline-2 focus-visible:outline-brand"
                                >
                                    Xem quán
                                </Link>
                            </DataCell>
                        </DataRow>
                    ))}
                </DataTable>
            </div>
        </>
    );
}
