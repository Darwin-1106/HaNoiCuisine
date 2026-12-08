// Admin create-dish page: basic dish fields first, seasons and tags are linked on the edit page after creation
import { AdminPageHeader } from '@/components/admin/layout-blocks';
import { adminMetadata } from '@/components/admin/metadata';
import { DishForm } from '../dish-form';

export const dynamic = 'force-dynamic';

export const metadata = adminMetadata('Thêm món', 'Tạo món ăn mới.');

export default function AdminNewDishPage() {
    return (
        <>
            <AdminPageHeader title="Thêm món" description="Sau khi tạo, bạn có thể gắn mùa ngon và tag." />
            <div className="w-full max-w-[772px]">
                <DishForm mode="create" />
            </div>
        </>
    );
}
