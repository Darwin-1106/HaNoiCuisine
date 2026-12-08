// Admin create-article page: empty article form, saved as a draft
import { AdminPageHeader } from '@/components/admin/layout-blocks';
import { adminMetadata } from '@/components/admin/metadata';
import { ArticleForm } from '../_components/article-form';

export const dynamic = 'force-dynamic';

export const metadata = adminMetadata('Viết bài mới', 'Tạo bài viết cẩm nang mới.');

export default function AdminNewArticlePage() {
    return (
        <>
            <AdminPageHeader title="Viết bài mới" description="Bài được lưu dạng bản nháp." />
            <ArticleForm />
        </>
    );
}
