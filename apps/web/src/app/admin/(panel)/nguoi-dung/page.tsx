// Admin users: read-only paged list with name search; shows only what the API returns (no email, no secrets)
import Link from 'next/link';
import type { ReactNode } from 'react';
import { DataCell, DataRow, DataTable, PersonCell, TableFooter } from '@/components/admin/data-table';
import { formatShortDate, rangeSummary } from '@/components/admin/format';
import { AdminPageHeader } from '@/components/admin/layout-blocks';
import { adminMetadata } from '@/components/admin/metadata';
import { Notice } from '@/components/admin/notice';
import { Tag } from '@/components/ui/tag';
import { getAdminUsers, orSignIn } from '@/lib/api/admin';
import { getPage, getText, type SearchParams } from '@/lib/search-params';
import { listPath, SearchBox } from '../tag/search-box';

export const dynamic = 'force-dynamic';

export const metadata = adminMetadata('Người dùng', 'Danh sách tài khoản, chỉ xem.');

const BASE_PATH = '/admin/nguoi-dung';
const PAGE_SIZE = 20;

export default async function AdminUsersPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
    const params = await searchParams;
    const q = getText(params, 'q', 100);
    const page = getPage(params);
    const users = orSignIn(await getAdminUsers({ q, page, limit: PAGE_SIZE }), listPath(BASE_PATH, { q, page }));
    const pastEnd = users.items.length === 0 && users.total > 0;

    let emptyMessage: ReactNode = 'Chưa có người dùng nào.';
    if (pastEnd) {
        emptyMessage = (
            <>
                Trang này không còn người dùng.{' '}
                <Link href={listPath(BASE_PATH, { q })} className="font-semibold text-ink-brand underline">
                    Về trang đầu
                </Link>
            </>
        );
    } else if (q) {
        emptyMessage = `Không có người dùng nào khớp “${q}”.`;
    }

    return (
        <>
            <AdminPageHeader title="Người dùng" description="Mới tham gia trước." />
            <Notice tone="success">
                Chỉ xem. Danh sách không hiển thị email hay dữ liệu mật khẩu; không có thao tác sửa hoặc xoá tài khoản.
            </Notice>
            <SearchBox action={BASE_PATH} label="Tìm người dùng theo tên" placeholder="Tìm theo tên..." query={q} />
            <DataTable
                caption={q ? `Người dùng khớp “${q}”, trang ${page}` : `Danh sách người dùng, trang ${page}`}
                columns={[
                    { label: 'Người dùng' },
                    { label: 'Vai trò' },
                    { label: 'Tham gia' },
                    { label: 'Đánh giá' },
                    { label: 'Yêu thích' },
                ]}
                isEmpty={users.items.length === 0}
                emptyMessage={emptyMessage}
                footer={
                    <TableFooter
                        summary={rangeSummary(users.page, users.limit, users.items.length, users.total, 'người dùng')}
                        page={users.page}
                        total={users.total}
                        limit={users.limit}
                        basePath={BASE_PATH}
                        query={{ q }}
                    />
                }
            >
                {users.items.map((user) => (
                    <DataRow key={user.id}>
                        <PersonCell name={user.name} />
                        <DataCell>
                            {user.role === 'ADMIN' ? <Tag tone="brand">Quản trị</Tag> : <Tag>Người dùng</Tag>}
                        </DataCell>
                        <DataCell className="whitespace-nowrap">
                            <time dateTime={user.createdAt}>{formatShortDate(user.createdAt)}</time>
                        </DataCell>
                        <DataCell>{user.reviewCount.toLocaleString('vi-VN')}</DataCell>
                        <DataCell>{user.favoriteCount.toLocaleString('vi-VN')}</DataCell>
                    </DataRow>
                ))}
            </DataTable>
        </>
    );
}
