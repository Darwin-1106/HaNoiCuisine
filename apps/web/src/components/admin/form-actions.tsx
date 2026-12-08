// Submit and cancel buttons for admin forms; submit is disabled and relabelled while the request is sending
import Link from 'next/link';
import { adminButton } from './button';

export type FormActionsProps = {
    pending: boolean;
    submitLabel?: string;
    pendingLabel?: string;
    cancelHref?: string;
    onCancel?: () => void;
    cancelLabel?: string;
    disabled?: boolean;
    layout?: 'row' | 'stack';
};

export function FormActions({
    pending,
    submitLabel = 'Lưu thay đổi',
    pendingLabel = 'Đang lưu...',
    cancelHref,
    onCancel,
    cancelLabel = 'Huỷ',
    disabled,
    layout = 'row',
}: FormActionsProps) {
    const stack = layout === 'stack';
    const size = stack ? 'lg' : 'md';
    const width = stack ? 'w-full' : '';
    let cancel = null;
    if (cancelHref) {
        cancel = (
            <Link href={cancelHref} className={adminButton('secondary', size, width)}>
                {cancelLabel}
            </Link>
        );
    } else if (onCancel) {
        cancel = (
            <button
                type="button"
                onClick={onCancel}
                disabled={pending}
                className={adminButton('secondary', size, width)}
            >
                {cancelLabel}
            </button>
        );
    }
    return (
        <div className={stack ? 'flex flex-col gap-2.5' : 'flex flex-wrap items-center justify-end gap-3'}>
            {stack ? null : cancel}
            <button
                type="submit"
                disabled={pending || disabled}
                aria-busy={pending ? true : undefined}
                className={adminButton('primary', size, width)}
            >
                {pending ? pendingLabel : submitLabel}
            </button>
            {stack ? cancel : null}
        </div>
    );
}
