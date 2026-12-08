// Admin dashboard: real totals from the admin lists, the five latest reviews and quick links to create pages
import Link from 'next/link';
import { adminButton } from '@/components/admin/button';
import { DataCell, DataRow, DataTable, PersonCell, RatingValue } from '@/components/admin/data-table';
import { AdminIcon, type AdminIconName } from '@/components/admin/icons';
import { AdminPageHeader } from '@/components/admin/layout-blocks';
import { adminMetadata } from '@/components/admin/metadata';
import { ReviewDeleteButton } from '@/components/admin/review-delete-button';
import {
    getAdminArticles,
    getAdminDishes,
    getAdminItineraries,
    getAdminRecipes,
    getAdminRestaurants,
    getAdminReviews,
    orSignIn,
} from '@/lib/api/admin';
import { StatCard } from '@/components/admin/stat-card';

export const dynamic = 'force-dynamic';

export const metadata = adminMetadata('Tổng quan', 'Số liệu nhanh về nội dung HàNội Cuisine.');

const quickActions = [
    { href: '/admin/quan-an/moi', label: 'Thêm quán ăn' },
    { href: '/admin/mon-an/moi', label: 'Thêm món ăn' },
    { href: '/admin/bai-viet/moi', label: 'Viết bài cẩm nang' },
    { href: '/admin/cong-thuc/moi', label: 'Thêm công thức' },
    { href: '/admin/lo-trinh/moi', label: 'Tạo lộ trình' },
];

export default async function AdminDashboardPage() {
    const [restaurants, dishes, recipes, articles, itineraries, reviews] = await Promise.all([
        getAdminRestaurants({ limit: 1 }),
        getAdminDishes({ limit: 1 }),
        getAdminRecipes({ limit: 1 }),
        getAdminArticles({ limit: 1 }),
        getAdminItineraries({ limit: 1 }),
        getAdminReviews({ limit: 5 }),
    ]);
    const path = '/admin';
    const latest = orSignIn(reviews, path);
    const stats: Array<{ label: string; value: number; icon: AdminIconName; href: string }> = [
        { label: 'Quán ăn', value: orSignIn(restaurants, path).total, icon: 'store', href: '/admin/quan-an' },
        { label: 'Món ăn', value: orSignIn(dishes, path).total, icon: 'utensils', href: '/admin/mon-an' },
        { label: 'Công thức', value: orSignIn(recipes, path).total, icon: 'book', href: '/admin/cong-thuc' },
        { label: 'Bài viết', value: orSignIn(articles, path).total, icon: 'file', href: '/admin/bai-viet' },
        { label: 'Lộ trình', value: orSignIn(itineraries, path).total, icon: 'route', href: '/admin/lo-trinh' },
        { label: 'Đánh giá', value: latest.total, icon: 'message', href: '/admin/danh-gia' },
    ];

    return (
        <>
            <AdminPageHeader title="Tổng quan" description="Số liệu đọc trực tiếp từ dữ liệu hiện có." />
            <section aria-labelledby="stats-heading">
                <h2 id="stats-heading" className="sr-only">
                    Số lượng nội dung
                </h2>
                <ul className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
                    {stats.map((stat) => (
                        <li key={stat.href}>
                            <StatCard label={stat.label} value={stat.value} icon={stat.icon} href={stat.href} />
                        </li>
                    ))}
                </ul>
            </section>
            <div className="flex flex-col gap-5 lg:flex-row lg:items-start">
                <section aria-labelledby="latest-reviews-heading" className="flex min-w-0 flex-1 flex-col gap-4">
                    <div className="flex items-center justify-between gap-4">
                        <h2 id="latest-reviews-heading" className="text-lg/[26px] font-semibold text-ink">
                            Đánh giá mới nhất
                        </h2>
                        <Link href="/admin/danh-gia" className={adminButton('ghost', 'md', 'px-3')}>
                            Xem tất cả
                            <AdminIcon name="arrow-right" className="size-4" />
                        </Link>
                    </div>
                    <DataTable
                        caption="Năm đánh giá mới nhất"
                        hideHeader
                        columns={[
                            { label: 'Người viết' },
                            { label: 'Quán' },
                            { label: 'Sao' },
                            { label: 'Nội dung' },
                            { label: 'Thao tác', srOnly: true },
                        ]}
                        isEmpty={latest.items.length === 0}
                        emptyMessage="Chưa có đánh giá nào."
                    >
                        {latest.items.map((review) => (
                            <DataRow key={review.id}>
                                <PersonCell name={review.user.name} />
                                <DataCell className="max-w-48 truncate">{review.restaurant.name}</DataCell>
                                <DataCell>
                                    <RatingValue value={review.rating} />
                                </DataCell>
                                <DataCell className="max-w-80">
                                    <span className="line-clamp-1">
                                        {review.comment ?? <span className="text-ink-muted">Không có nội dung</span>}
                                    </span>
                                </DataCell>
                                <DataCell className="w-12">
                                    <ReviewDeleteButton
                                        reviewId={review.id}
                                        authorName={review.user.name}
                                        restaurantName={review.restaurant.name}
                                    />
                                </DataCell>
                            </DataRow>
                        ))}
                    </DataTable>
                </section>
                <section
                    aria-labelledby="quick-actions-heading"
                    className="flex w-full flex-col gap-3 rounded-2xl border border-line bg-surface p-6 lg:w-80"
                >
                    <h2 id="quick-actions-heading" className="text-lg/[26px] font-semibold text-ink">
                        Thao tác nhanh
                    </h2>
                    <ul className="flex flex-col gap-3">
                        {quickActions.map((action) => (
                            <li key={action.href}>
                                <Link href={action.href} className={adminButton('secondary', 'md', 'w-full')}>
                                    {action.label}
                                </Link>
                            </li>
                        ))}
                    </ul>
                </section>
            </div>
        </>
    );
}
