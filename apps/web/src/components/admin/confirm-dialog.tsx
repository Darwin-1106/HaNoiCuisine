// Accessible confirm dialog for destructive admin actions: focus trap, Escape and backdrop close, focus returns to the trigger
'use client';

import { useEffect, useId, useLayoutEffect, useRef, type KeyboardEvent, type ReactNode } from 'react';
import { adminButton } from './button';
import { AdminIcon } from './icons';

export type ConfirmDialogProps = {
    open: boolean;
    title: string;
    children: ReactNode;
    confirmLabel: string;
    pendingLabel?: string;
    cancelLabel?: string;
    pending?: boolean;
    error?: string | null;
    restoreFocus?: boolean;
    onConfirm: () => void;
    onCancel: () => void;
};

const FOCUSABLE =
    'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function ConfirmDialog({
    open,
    title,
    children,
    confirmLabel,
    pendingLabel = 'Đang xử lý...',
    cancelLabel = 'Huỷ',
    pending = false,
    error,
    restoreFocus = true,
    onConfirm,
    onCancel,
}: ConfirmDialogProps) {
    const id = useId();
    const titleId = `${id}-title`;
    const bodyId = `${id}-body`;
    const dialogRef = useRef<HTMLDivElement>(null);
    const cancelRef = useRef<HTMLButtonElement>(null);
    const restoreRef = useRef(restoreFocus);

    useLayoutEffect(() => {
        restoreRef.current = restoreFocus;
    }, [restoreFocus]);

    useEffect(() => {
        if (!open) {
            return;
        }
        const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
        cancelRef.current?.focus();
        return () => {
            if (restoreRef.current && previous?.isConnected) {
                previous.focus();
            }
        };
    }, [open]);

    if (!open) {
        return null;
    }

    const close = () => {
        if (!pending) {
            onCancel();
        }
    };

    const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
        if (event.key === 'Escape') {
            event.stopPropagation();
            close();
            return;
        }
        if (event.key !== 'Tab' || !dialogRef.current) {
            return;
        }
        const items = Array.from(dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE));
        if (items.length === 0) {
            event.preventDefault();
            return;
        }
        const first = items[0];
        const last = items[items.length - 1];
        const active = document.activeElement;
        if (event.shiftKey && (active === first || !dialogRef.current.contains(active))) {
            event.preventDefault();
            last.focus();
        } else if (!event.shiftKey && (active === last || !dialogRef.current.contains(active))) {
            event.preventDefault();
            first.focus();
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onKeyDown={onKeyDown}>
            <div aria-hidden="true" className="absolute inset-0 bg-[#2b1c14]/55" onClick={close} />
            <div
                ref={dialogRef}
                role="alertdialog"
                aria-modal="true"
                aria-labelledby={titleId}
                aria-describedby={bodyId}
                className="relative flex w-full max-w-[440px] flex-col gap-4 rounded-3xl bg-surface p-7 shadow-[0_12px_32px_rgba(43,29,20,0.14)]"
            >
                <span className="flex size-12 items-center justify-center rounded-full bg-brand-subtle text-ink-brand">
                    <AdminIcon name="trash" />
                </span>
                <h2 id={titleId} className="font-serif text-title text-ink">
                    {title}
                </h2>
                <div id={bodyId} className="text-base/[26px] text-ink-secondary">
                    {children}
                </div>
                {error ? (
                    <p
                        role="alert"
                        className="rounded-[10px] bg-brand-subtle px-3 py-2.5 text-xs/4 font-medium text-ink-brand"
                    >
                        {error}
                    </p>
                ) : null}
                <div className="flex flex-wrap justify-end gap-3 pt-2">
                    <button
                        ref={cancelRef}
                        type="button"
                        onClick={close}
                        aria-disabled={pending ? true : undefined}
                        className={adminButton('secondary')}
                    >
                        {cancelLabel}
                    </button>
                    <button
                        type="button"
                        onClick={pending ? undefined : onConfirm}
                        aria-disabled={pending ? true : undefined}
                        aria-busy={pending ? true : undefined}
                        className={adminButton('danger')}
                    >
                        {pending ? pendingLabel : confirmLabel}
                    </button>
                </div>
            </div>
        </div>
    );
}
