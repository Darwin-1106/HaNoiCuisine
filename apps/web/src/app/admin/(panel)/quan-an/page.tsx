// Admin restaurant list: every restaurant (hidden ones too) with district, address, visibility switch and edit link
import Link from 'next/link';
import { iconButtonClass } from '@/components/admin/button';
import { DataCell, DataRow, DataTable, PrimaryCell, TableFooter } from '@/components/admin/data-table';
import { rangeSummary } from '@/components/admin/format';
import { AdminIcon } from '@/components/admin/icons';
import { AdminPageHeader } from '@/components/admin/layout-blocks';
import { adminMetadata } from '@/components/admin/metadata';
import { getAdminDistricts, getAdminRestaurants, orSignIn } from '@/lib/api/admin';
import { getPage, type SearchParams } from '@/lib/search-params';
import { VisibilityToggle } from './visibility-toggle';

export const dynamic = 'force-dynamic';

export const metadata = adminMetadata('Quán ăn', 'Quản lý quán ăn: thông tin, món ăn, thẻ và trạng thái hiển thị.');

const PAGE_SIZE = 20;
const BASE_PATH = '/admin/quan-an';

export default async function AdminRestaurantsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
    const page = getPage(await searchParams);
    const path = page > 1 ? `${BASE_PATH}?page=${page}` : BASE_PATH;
    const [restaurantPage, districtList] = await Promise.all([
        getAdminRestaurants({ page, limit: PAGE_SIZE }),
        getAdminDistricts(),
    ]);
    const restaurants = orSignIn(restaurantPage, path);
    const districts = new Map(orSignIn(districtList, path).map((district) => [district.id, district.name]));
    const pastEnd = restaurants.items.length === 0 && restaurants.total > 0;

    return (
        <>
            <AdminPageHeader
                title="Quán ăn"
                description="Quán mới luôn được tạo ở trạng thái ẩn."
                action={{ href: `${BASE_PATH}/moi`, label: 'Thêm quán' }}
            />
            <DataTable
                caption={`Danh sách quán ăn, trang ${page}`}
                columns={[
                    { label: 'Quán' },
                    { label: 'Quận' },
                    { label: 'Địa chỉ' },
                    { label: 'Hiển thị' },
                    { label: 'Thao tác', srOnly: true },
                ]}
                isEmpty={restaurants.items.length === 0}
                emptyMessage={
                    pastEnd ? (
                        <>
                            Trang này không còn quán.{' '}
                            <Link href={BASE_PATH} className="font-semibold text-ink-brand underline">
                                Về trang đầu
                            </Link>
                        </>
                    ) : (
                        'Chưa có quán nào.'
                    )
                }
                footer={
                    <TableFooter
                        summary={rangeSummary(
                            restaurants.page,
                            restaurants.limit,
                            restaurants.items.length,
                            restaurants.total,
                            'quán',
                        )}
                        page={restaurants.page}
                        total={restaurants.total}
                        limit={restaurants.limit}
                        basePath={BASE_PATH}
                    />
                }
            >
                {restaurants.items.map((restaurant) => {
                    const editHref = `${BASE_PATH}/${restaurant.id}`;
                    return (
                        <DataRow key={restaurant.id}>
                            <PrimaryCell
                                title={restaurant.name}
                                subtitle={`/quan-an/${restaurant.slug}`}
                                href={editHref}
                            />
                            <DataCell className="whitespace-nowrap">
                                {districts.get(restaurant.districtId) ?? (
                                    <span className="text-ink-muted">Không rõ</span>
                                )}
                            </DataCell>
                            <DataCell className="max-w-72 min-w-48">
                                <span className="line-clamp-2">{restaurant.address}</span>
                            </DataCell>
                            <DataCell className="w-24">
                                <VisibilityToggle
                                    restaurantId={restaurant.id}
                                    restaurantName={restaurant.name}
                                    published={restaurant.published}
                                />
                            </DataCell>
                            <DataCell className="w-14">
                                <Link href={editHref} className={iconButtonClass}>
                                    <AdminIcon name="pencil" className="size-[18px]" />
                                    <span className="sr-only">Sửa {restaurant.name}</span>
                                </Link>
                            </DataCell>
                        </DataRow>
                    );
                })}
            </DataTable>
        </>
    );
}
