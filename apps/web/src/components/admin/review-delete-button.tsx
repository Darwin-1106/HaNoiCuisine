// Delete one review after confirmation (DELETE /admin/reviews/:id), then refresh the list
'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { iconButtonClass } from './button';
import { ConfirmDialog } from './confirm-dialog';
import { AdminIcon } from './icons';
import { useAdminMutation } from './use-admin-mutation';

export type ReviewDeleteButtonProps = { reviewId: number; authorName: string; restaurantName: string };

export function ReviewDeleteButton({ reviewId, authorName, restaurantName }: ReviewDeleteButtonProps) {
    const [open, setOpen] = useState(false);
    const [restoreFocus, setRestoreFocus] = useState(true);
    const mutation = useAdminMutation();
    const router = useRouter();

    const openDialog = () => {
        mutation.reset();
        setRestoreFocus(true);
        setOpen(true);
    };

    const confirm = async () => {
        const result = await mutation.run(`/admin/reviews/${reviewId}`, 'DELETE');
        if (result.ok) {
            setRestoreFocus(false);
            setOpen(false);
            document.getElementById('admin-title')?.focus();
        } else if (result.status === 404) {
            router.refresh();
        }
    };

    return (
        <>
            <button type="button" onClick={openDialog} className={iconButtonClass}>
                <AdminIcon name="trash" className="size-[18px]" />
                <span className="sr-only">
                    Xoá đánh giá của {authorName} cho {restaurantName}
                </span>
            </button>
            <ConfirmDialog
                open={open}
                title="Xoá đánh giá này?"
                confirmLabel="Xoá vĩnh viễn"
                pendingLabel="Đang xoá..."
                pending={mutation.pending}
                error={mutation.error}
                restoreFocus={restoreFocus}
                onConfirm={confirm}
                onCancel={() => setOpen(false)}
            >
                Đánh giá của <strong className="font-semibold text-ink">{authorName}</strong> cho{' '}
                <strong className="font-semibold text-ink">{restaurantName}</strong> sẽ bị xoá vĩnh viễn. Không thể hoàn
                tác.
            </ConfirmDialog>
        </>
    );
}
