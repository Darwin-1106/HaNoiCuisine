// Delete one admin record after confirmation, then go back to its list; 409 keeps the dialog open with the reason
'use client';

import { useRouter } from 'next/navigation';
import { useState, type ReactNode } from 'react';
import { adminButton } from './button';
import { ConfirmDialog } from './confirm-dialog';
import { AdminIcon } from './icons';
import { useAdminMutation } from './use-admin-mutation';

export type DeleteEntityButtonProps = {
    apiPath: string;
    listHref: string;
    label: string;
    title: string;
    children: ReactNode;
};

export function DeleteEntityButton({ apiPath, listHref, label, title, children }: DeleteEntityButtonProps) {
    const [open, setOpen] = useState(false);
    const mutation = useAdminMutation({ refresh: false });
    const router = useRouter();

    const openDialog = () => {
        mutation.reset();
        setOpen(true);
    };

    const confirm = async () => {
        const result = await mutation.run(apiPath, 'DELETE');
        if (result.ok || result.status === 404) {
            router.replace(listHref);
            router.refresh();
        }
    };

    return (
        <>
            <button type="button" onClick={openDialog} className={adminButton('danger')}>
                <AdminIcon name="trash" className="size-4" />
                {label}
            </button>
            <ConfirmDialog
                open={open}
                title={title}
                confirmLabel="Xoá vĩnh viễn"
                pendingLabel="Đang xoá..."
                pending={mutation.pending}
                error={mutation.error}
                onConfirm={confirm}
                onCancel={() => setOpen(false)}
            >
                {children}
            </ConfirmDialog>
        </>
    );
}
