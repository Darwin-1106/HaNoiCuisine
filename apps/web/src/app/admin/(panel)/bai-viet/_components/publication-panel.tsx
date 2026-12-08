// Publication card on the article editor: publish now, or take the article down after confirmation
'use client';

import Link from 'next/link';
import { useState } from 'react';
import { adminButton } from '@/components/admin/button';
import { ConfirmDialog } from '@/components/admin/confirm-dialog';
import { Notice } from '@/components/admin/notice';
import { useAdminMutation } from '@/components/admin/use-admin-mutation';
import { Tag } from '@/components/ui/tag';
import {
    UNPUBLISH_BODY,
    formatDateTime,
    publicArticlePath,
    statusLabels,
    type ArticleStatus,
} from '../_lib/article-status';

export type PublicationPanelProps = {
    articleId: number;
    title: string;
    slug: string;
    status: ArticleStatus;
    publishedAt: string | null;
};

export function PublicationPanel({ articleId, title, slug, status, publishedAt }: PublicationPanelProps) {
    const mutation = useAdminMutation();
    const [confirming, setConfirming] = useState(false);
    const [done, setDone] = useState<string | null>(null);

    const setPublished = async (published: boolean) => {
        setDone(null);
        const result = await mutation.run(`/admin/articles/${articleId}/publication`, 'PATCH', { published });
        if (result.ok) {
            setConfirming(false);
            setDone(published ? 'Đã xuất bản bài viết.' : 'Đã gỡ bài viết xuống.');
        }
    };

    const openConfirm = () => {
        mutation.reset();
        setDone(null);
        setConfirming(true);
    };

    return (
        <section
            aria-labelledby="xuat-ban-bai-viet"
            className="flex flex-col gap-4 rounded-2xl border border-line bg-surface p-5"
        >
            <div className="flex items-center justify-between gap-3">
                <h2 id="xuat-ban-bai-viet" className="text-lg/[26px] font-semibold text-ink">
                    Xuất bản
                </h2>
                <Tag tone={status === 'published' ? 'success' : status === 'scheduled' ? 'brand' : 'neutral'}>
                    {statusLabels[status]}
                </Tag>
            </div>
            <p className="text-sm/[22px] text-ink-secondary">
                {status === 'draft' ? 'Bài chưa hiện trên trang cẩm nang.' : null}
                {status === 'scheduled' && publishedAt ? (
                    <>
                        Sẽ hiện từ <time dateTime={publishedAt}>{formatDateTime(publishedAt)}</time>.
                    </>
                ) : null}
                {status === 'published' && publishedAt ? (
                    <>
                        Đăng lúc <time dateTime={publishedAt}>{formatDateTime(publishedAt)}</time>.
                    </>
                ) : null}
            </p>
            {done ? <Notice tone="success">{done}</Notice> : null}
            {mutation.error && !confirming ? <Notice tone="error">{mutation.error}</Notice> : null}
            <div className="flex flex-col gap-2.5">
                {status !== 'published' ? (
                    <button
                        type="button"
                        onClick={() => setPublished(true)}
                        disabled={mutation.pending}
                        aria-busy={mutation.pending ? true : undefined}
                        className={adminButton('primary', 'md', 'w-full')}
                    >
                        {mutation.pending ? 'Đang xử lý...' : 'Xuất bản ngay'}
                    </button>
                ) : null}
                {status !== 'draft' ? (
                    <button
                        type="button"
                        onClick={openConfirm}
                        disabled={mutation.pending}
                        className={adminButton('secondary', 'md', 'w-full')}
                    >
                        {status === 'scheduled' ? 'Huỷ lịch, về bản nháp' : 'Gỡ xuống'}
                    </button>
                ) : null}
                {status === 'published' ? (
                    <Link href={publicArticlePath(slug)} className={adminButton('ghost', 'md', 'w-full')}>
                        Xem trên trang
                    </Link>
                ) : null}
            </div>
            <ConfirmDialog
                open={confirming}
                title="Gỡ bài viết xuống?"
                confirmLabel="Gỡ xuống"
                pendingLabel="Đang gỡ..."
                pending={mutation.pending}
                error={mutation.error}
                onConfirm={() => setPublished(false)}
                onCancel={() => setConfirming(false)}
            >
                <strong className="font-semibold text-ink">{title}</strong> {UNPUBLISH_BODY}
            </ConfirmDialog>
        </section>
    );
}
