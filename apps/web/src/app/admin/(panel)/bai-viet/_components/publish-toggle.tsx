// Inline "Xuất bản" switch for one article row: publishes at once, takes down only after confirmation
'use client';

import { useState } from 'react';
import { ConfirmDialog } from '@/components/admin/confirm-dialog';
import { Toggle } from '@/components/admin/fields';
import { useAdminMutation } from '@/components/admin/use-admin-mutation';
import { UNPUBLISH_BODY } from '../_lib/article-status';

export type PublishToggleProps = { articleId: number; title: string; published: boolean };

export function PublishToggle({ articleId, title, published }: PublishToggleProps) {
    const mutation = useAdminMutation();
    const [checked, setChecked] = useState(published);
    const [confirming, setConfirming] = useState(false);

    const send = (next: boolean) =>
        mutation.run(`/admin/articles/${articleId}/publication`, 'PATCH', { published: next });

    const onChange = async (next: boolean) => {
        mutation.reset();
        if (!next) {
            setConfirming(true);
            return;
        }
        setChecked(true);
        const result = await send(true);
        if (!result.ok) {
            setChecked(false);
        }
    };

    const confirmUnpublish = async () => {
        const result = await send(false);
        if (result.ok) {
            setChecked(false);
            setConfirming(false);
        }
    };

    return (
        <div className="flex flex-col items-start gap-1">
            <Toggle
                label={`Xuất bản “${title}”`}
                hideLabel
                checked={checked}
                pending={mutation.pending}
                onChange={onChange}
            />
            {mutation.error && !confirming ? (
                <p role="alert" className="max-w-40 text-xs/4 font-medium text-ink-brand">
                    {mutation.error}
                </p>
            ) : null}
            <ConfirmDialog
                open={confirming}
                title="Gỡ bài viết xuống?"
                confirmLabel="Gỡ xuống"
                pendingLabel="Đang gỡ..."
                pending={mutation.pending}
                error={mutation.error}
                onConfirm={confirmUnpublish}
                onCancel={() => setConfirming(false)}
            >
                <strong className="font-semibold text-ink">{title}</strong> {UNPUBLISH_BODY}
            </ConfirmDialog>
        </div>
    );
}
