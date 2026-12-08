// Admin create recipe page: loads the dish picker, then the empty recipe form
import Link from 'next/link';
import { AdminPageHeader } from '@/components/admin/layout-blocks';
import { adminMetadata } from '@/components/admin/metadata';
import { Notice } from '@/components/admin/notice';
import { orSignIn } from '@/lib/api/admin';
import { getDishOptions } from '../dish-options';
import { RecipeForm } from '../recipe-form';

export const dynamic = 'force-dynamic';

export const metadata = adminMetadata('Thêm công thức', 'Viết công thức mới cho một món ăn.');

export default async function NewRecipePage() {
    const dishes = orSignIn(await getDishOptions(), '/admin/cong-thuc/moi');

    return (
        <>
            <AdminPageHeader title="Thêm công thức" description="Các ô có dấu * là bắt buộc." />
            {dishes.length === 0 ? (
                <Notice tone="info">
                    Chưa có món ăn nào.{' '}
                    <Link href="/admin/mon-an/moi" className="font-semibold underline">
                        Thêm món ăn
                    </Link>{' '}
                    trước khi viết công thức.
                </Notice>
            ) : (
                <RecipeForm dishes={dishes} />
            )}
        </>
    );
}
