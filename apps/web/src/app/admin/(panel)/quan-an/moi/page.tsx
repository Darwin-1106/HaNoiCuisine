// Admin create-restaurant page: empty restaurant form; the new restaurant starts hidden
import { AdminPageHeader, FormCard } from '@/components/admin/layout-blocks';
import { adminMetadata } from '@/components/admin/metadata';
import { getAdminDistricts, orSignIn } from '@/lib/api/admin';
import { RestaurantEditor } from '../restaurant-editor';

export const dynamic = 'force-dynamic';

export const metadata = adminMetadata('Thêm quán', 'Tạo quán ăn mới.');

export default async function AdminNewRestaurantPage() {
    const districts = orSignIn(await getAdminDistricts(), '/admin/quan-an/moi');

    return (
        <>
            <AdminPageHeader title="Thêm quán" />
            <RestaurantEditor
                districts={districts}
                side={
                    <FormCard title="Trạng thái">
                        <p className="text-sm/[22px] text-ink-secondary">
                            Quán mới được tạo ở trạng thái ẩn. Sau khi tạo, bạn có thể gắn món, gắn thẻ và bật hiển thị.
                        </p>
                    </FormCard>
                }
            />
        </>
    );
}
