// Admin edit-dish page: dish fields, season links with best months, tag links and usage counts from real data
import { DeleteEntityButton } from '@/components/admin/delete-entity-button';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { adminButton } from '@/components/admin/button';
import { EditLayout, FormCard, AdminPageHeader, MetaRow } from '@/components/admin/layout-blocks';
import { adminMetadata } from '@/components/admin/metadata';
import { Notice } from '@/components/admin/notice';
import { getAdminDish, getAdminSeasons, getAdminTags, orSignIn, parseAdminId } from '@/lib/api/admin';
import type { AdminTagListItem } from '@/lib/api/admin-types';
import { getParam, type SearchParams } from '@/lib/search-params';
import { DishForm } from '../dish-form';
import { DishSeasons } from '../dish-seasons';
import { DishTags } from '../dish-tags';
import { getFreshPublicDish } from './public-dish';

export const dynamic = 'force-dynamic';

export const metadata = adminMetadata('Sửa món', 'Sửa thông tin, mùa ngon và tag của món ăn.');

const TAG_PAGE_SIZE = 50;
const MAX_TAG_PAGES = 20;

async function getAllAdminTags(): Promise<AdminTagListItem[] | null> {
    const items: AdminTagListItem[] = [];
    for (let page = 1; page <= MAX_TAG_PAGES; page += 1) {
        const result = await getAdminTags({ page, limit: TAG_PAGE_SIZE });
        if (!result) {
            return null;
        }
        items.push(...result.items);
        if (result.items.length < TAG_PAGE_SIZE || items.length >= result.total) {
            break;
        }
    }
    return items;
}

type Props = { params: Promise<{ id: string }>; searchParams: Promise<SearchParams> };

export default async function AdminEditDishPage({ params, searchParams }: Props) {
    const id = parseAdminId((await params).id);
    if (id === null) {
        notFound();
    }
    const created = getParam(await searchParams, 'moi') === '1';
    const path = `/admin/mon-an/${id}`;
    const dish = orSignIn(await getAdminDish(id), path);
    const [seasons, tags, publicDish] = await Promise.all([
        getAdminSeasons(),
        getAllAdminTags(),
        getFreshPublicDish(dish.slug),
    ]);
    const publicPath = `/mon-an/${encodeURIComponent(dish.slug)}`;

    return (
        <>
            <AdminPageHeader title={`Sửa món: ${dish.name}`}>
                <Link href={publicPath} className={adminButton('secondary')}>
                    Xem trang món
                </Link>
                <DeleteEntityButton
                    apiPath={`/admin/dishes/${dish.id}`}
                    listHref="/admin/mon-an"
                    label="Xoá món"
                    title="Xoá món ăn này?"
                >
                    <strong className="font-semibold text-ink">{dish.name}</strong> sẽ bị xoá vĩnh viễn, kèm liên kết
                    với quán, mùa và tag. Món đang có công thức hoặc nằm trong lộ trình thì không xoá được.
                </DeleteEntityButton>
            </AdminPageHeader>
            {created ? <Notice tone="success">Đã tạo món. Bây giờ bạn có thể gắn mùa ngon và tag.</Notice> : null}
            <EditLayout
                main={
                    <>
                        <DishForm mode="edit" dish={dish} />
                        <DishSeasons dishId={dish.id} seasons={orSignIn(seasons, path)} links={dish.seasons} />
                        <DishTags
                            dishId={dish.id}
                            tags={orSignIn(tags, path)}
                            linkedSlugs={publicDish ? publicDish.tags.map((item) => item.tag.slug) : null}
                        />
                    </>
                }
                side={
                    <FormCard title="Đang được dùng">
                        <dl className="flex flex-col gap-4">
                            <MetaRow label="Quán bán món này" value={dish.restaurantCount.toLocaleString('vi-VN')} />
                            {publicDish ? (
                                <MetaRow label="Công thức" value={publicDish.recipes.length.toLocaleString('vi-VN')} />
                            ) : null}
                            <MetaRow label="Mã món" value={`#${dish.id}`} />
                        </dl>
                        <p className="text-xs/4 font-medium text-ink-muted">
                            Chưa hỗ trợ xoá món hay tải ảnh món từ trang quản trị.
                        </p>
                    </FormCard>
                }
            />
        </>
    );
}
