// Home page: rotating table of the first twelve dishes, the dish picker and the Khám phá Hà Nội folding fan
import type { Metadata } from 'next';
import { pageMetadata } from '@/components/seo/page-metadata';
import { ExploreFan } from '@/components/home/explore-fan';
import { HomeDishes } from '@/components/home/home-dishes';
import { pickInitialIndex, toHomeDish, type HomeDish } from '@/components/home/home-data';
import { Container } from '@/components/ui/container';
import { EmptyState, ErrorState } from '@/components/ui/states';
import { listDishes } from '@/lib/api/public';
import './home.css';

export const dynamic = 'force-dynamic';

export function generateMetadata(): Metadata {
    return pageMetadata({
        title: 'Ẩm thực Hà Nội theo mùa',
        description:
            'Xoay bàn ăn để chọn món Hà Nội theo mùa, rồi khám phá quán ngon, công thức, cẩm nang và lộ trình một ngày.',
        path: '/',
    });
}

const HOME_DISH_LIMIT = 12;

async function loadDishes(): Promise<HomeDish[] | null> {
    try {
        const result = await listDishes({ limit: HOME_DISH_LIMIT });
        return result.items.slice(0, HOME_DISH_LIMIT).map(toHomeDish);
    } catch {
        return null;
    }
}

export default async function HomePage() {
    const dishes = await loadDishes();

    return (
        <>
            {dishes && dishes.length > 0 ? (
                <HomeDishes dishes={dishes} initialIndex={pickInitialIndex(dishes, new Date())} />
            ) : (
                <Container className="flex flex-col gap-8 py-12 lg:py-16">
                    <h1 className="text-center font-serif text-display-s text-ink lg:text-display">
                        Ẩm thực Hà Nội theo mùa
                    </h1>
                    {dishes ? (
                        <EmptyState title="Chưa có món ăn nào">Thực đơn đang được cập nhật.</EmptyState>
                    ) : (
                        <ErrorState>Chưa tải được danh sách món. Vui lòng thử lại sau.</ErrorState>
                    )}
                </Container>
            )}
            <ExploreFan />
        </>
    );
}
