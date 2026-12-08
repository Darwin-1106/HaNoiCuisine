// Admin edit-restaurant page: restaurant form, visibility switch, linked dishes and tag links
import { notFound } from 'next/navigation';
import { AdminPageHeader, FormCard, MetaRow } from '@/components/admin/layout-blocks';
import { adminMetadata } from '@/components/admin/metadata';
import { Notice } from '@/components/admin/notice';
import {
    getAdminDishes,
    getAdminDistricts,
    getAdminRestaurant,
    getAdminTags,
    orSignIn,
    parseAdminId,
} from '@/lib/api/admin';
import { getParam, type SearchParams } from '@/lib/search-params';
import { RestaurantDishes } from '../restaurant-dishes';
import { RestaurantEditor } from '../restaurant-editor';
import { RestaurantTags } from '../restaurant-tags';
import { PICKER_LIMIT } from '../restaurant-form-utils';
import { VisibilityToggle } from '../visibility-toggle';

export const dynamic = 'force-dynamic';

export const metadata = adminMetadata('Sửa quán', 'Sửa thông tin, món ăn, thẻ và trạng thái hiển thị của quán.');

type Props = { params: Promise<{ id: string }>; searchParams: Promise<SearchParams> };

export default async function AdminEditRestaurantPage({ params, searchParams }: Props) {
    const id = parseAdminId((await params).id);
    if (id === null) {
        notFound();
    }
    const created = getParam(await searchParams, 'moi') === '1';
    const path = `/admin/quan-an/${id}`;
    const [restaurant, districts, dishes, tags] = await Promise.all([
        getAdminRestaurant(id),
        getAdminDistricts(),
        getAdminDishes({ limit: PICKER_LIMIT }),
        getAdminTags({ limit: PICKER_LIMIT }),
    ]);
    const current = orSignIn(restaurant, path);
    const districtList = orSignIn(districts, path);
    const dishPage = orSignIn(dishes, path);
    const tagPage = orSignIn(tags, path);
    const signatureCount = current.dishes.filter((link) => link.signature).length;

    return (
        <>
            <AdminPageHeader title={`Sửa quán: ${current.name}`} />
            {created ? (
                <Notice tone="success">Đã tạo quán. Quán đang ẩn; bật Hiển thị công khai khi đã sẵn sàng.</Notice>
            ) : null}
            <RestaurantEditor
                key={current.id}
                restaurant={current}
                districts={districtList}
                side={
                    <>
                        <FormCard title="Trạng thái">
                            <VisibilityToggle
                                variant="card"
                                restaurantId={current.id}
                                restaurantName={current.name}
                                published={current.published}
                            />
                        </FormCard>
                        <FormCard title="Thông tin">
                            <dl className="flex flex-col gap-3">
                                <MetaRow label="Mã quán" value={`#${current.id}`} />
                                <MetaRow label="Món đã gắn" value={current.dishes.length} />
                                <MetaRow label="Món ký tên" value={signatureCount} />
                            </dl>
                        </FormCard>
                    </>
                }
            >
                <RestaurantDishes restaurantId={current.id} links={current.dishes} dishes={dishPage} />
                <RestaurantTags restaurantId={current.id} tags={tagPage} />
            </RestaurantEditor>
        </>
    );
}
