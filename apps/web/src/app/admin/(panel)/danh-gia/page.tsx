// Admin reviews moderation: newest reviews first with paging, each deletable after confirmation
import Link from 'next/link';
import { DataCell, DataRow, DataTable, PersonCell, RatingValue, TableFooter } from '@/components/admin/data-table';
import { formatShortDate, rangeSummary } from '@/components/admin/format';
import { AdminPageHeader } from '@/components/admin/layout-blocks';
import { adminMetadata } from '@/components/admin/metadata';
import { ReviewDeleteButton } from '@/components/admin/review-delete-button';
import { getAdminReviews, orSignIn } from '@/lib/api/admin';
import { getPage, type SearchParams } from '@/lib/search-params';

export const dynamic = 'force-dynamic';

export const metadata = adminMetadata('Đánh giá', 'Kiểm duyệt đánh giá của người dùng.');

const PAGE_SIZE = 20;

export default async function AdminReviewsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
    const page = getPage(await searchParams);
    const path = page > 1 ? `/admin/danh-gia?page=${page}` : '/admin/danh-gia';
    const reviews = orSignIn(await getAdminReviews({ page, limit: PAGE_SIZE }), path);
    const pastEnd = reviews.items.length === 0 && reviews.total > 0;

    return (
        <>
            <AdminPageHeader title="Đánh giá" description="Mới nhất trước. Xoá là vĩnh viễn." />
            <DataTable
                caption={`Danh sách đánh giá, trang ${page}`}
                columns={[
                    { label: 'Người viết' },
                    { label: 'Quán' },
                    { label: 'Sao' },
                    { label: 'Nội dung' },
                    { label: 'Ngày' },
                    { label: 'Thao tác', srOnly: true },
                ]}
                isEmpty={reviews.items.length === 0}
                emptyMessage={
                    pastEnd ? (
                        <>
                            Trang này không còn đánh giá.{' '}
                            <Link href="/admin/danh-gia" className="font-semibold text-ink-brand underline">
                                Về trang đầu
                            </Link>
                        </>
                    ) : (
                        'Chưa có đánh giá nào.'
                    )
                }
                footer={
                    <TableFooter
                        summary={rangeSummary(
                            reviews.page,
                            reviews.limit,
                            reviews.items.length,
                            reviews.total,
                            'đánh giá',
                        )}
                        page={reviews.page}
                        total={reviews.total}
                        limit={reviews.limit}
                        basePath="/admin/danh-gia"
                    />
                }
            >
                {reviews.items.map((review) => (
                    <DataRow key={review.id}>
                        <PersonCell name={review.user.name} />
                        <DataCell className="max-w-48">
                            <Link
                                href={`/quan-an/${encodeURIComponent(review.restaurant.slug)}`}
                                className="line-clamp-2 hover:text-ink-brand hover:underline"
                            >
                                {review.restaurant.name}
                            </Link>
                        </DataCell>
                        <DataCell>
                            <RatingValue value={review.rating} />
                        </DataCell>
                        <DataCell className="max-w-96 min-w-60">
                            <span className="line-clamp-2">
                                {review.comment ?? <span className="text-ink-muted">Không có nội dung</span>}
                            </span>
                        </DataCell>
                        <DataCell className="whitespace-nowrap text-ink-muted">
                            <time dateTime={review.createdAt}>{formatShortDate(review.createdAt)}</time>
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
            <p className="text-xs/4 font-medium text-ink-muted">Chỉ hiện tên hiển thị của người viết.</p>
        </>
    );
}
