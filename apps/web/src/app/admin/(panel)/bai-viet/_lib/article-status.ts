// Article publication status from publishedAt, labels, Hà Nội date-time formatting and the public article path
export type ArticleStatus = 'draft' | 'scheduled' | 'published';

export const ARTICLES_PATH = '/admin/bai-viet';

export const statusLabels: Record<ArticleStatus, string> = {
    draft: 'Bản nháp',
    scheduled: 'Đã lên lịch',
    published: 'Đã xuất bản',
};

export const UNPUBLISH_BODY =
    'sẽ chuyển về bản nháp và ẩn khỏi trang cẩm nang. Khi xuất bản lại, ngày đăng sẽ là thời điểm mới.';

export function articleStatus(publishedAt: string | null, now: number = Date.now()): ArticleStatus {
    if (publishedAt === null) {
        return 'draft';
    }
    const time = new Date(publishedAt).getTime();
    if (Number.isNaN(time)) {
        return 'draft';
    }
    return time > now ? 'scheduled' : 'published';
}

export function withStatus<T extends { publishedAt: string | null }>(
    items: T[],
    now: number = Date.now(),
): Array<T & { status: ArticleStatus }> {
    return items.map((item) => ({ ...item, status: articleStatus(item.publishedAt, now) }));
}

const datePart = new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    timeZone: 'Asia/Ho_Chi_Minh',
});

const timePart = new Intl.DateTimeFormat('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
    timeZone: 'Asia/Ho_Chi_Minh',
});

export function formatDateTime(iso: string): string {
    const date = new Date(iso);
    return Number.isNaN(date.getTime()) ? '—' : `${datePart.format(date)} lúc ${timePart.format(date)}`;
}

export function publicArticlePath(slug: string): string {
    return `/cam-nang/${encodeURIComponent(slug)}`;
}

export function editArticlePath(id: number): string {
    return `${ARTICLES_PATH}/${id}`;
}
