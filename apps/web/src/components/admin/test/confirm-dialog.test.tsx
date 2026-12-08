// Confirm dialog tests: alertdialog semantics, initial focus, focus trap, Escape/backdrop close, focus return
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { ConfirmDialog } from '../confirm-dialog';

function Harness({ onConfirm = vi.fn(), pending = false, error = null as string | null }) {
    const [open, setOpen] = useState(false);
    return (
        <>
            <button type="button" onClick={() => setOpen(true)}>
                Mở hộp thoại
            </button>
            <ConfirmDialog
                open={open}
                title="Xoá mục này?"
                confirmLabel="Xoá vĩnh viễn"
                pending={pending}
                error={error}
                onConfirm={onConfirm}
                onCancel={() => setOpen(false)}
            >
                Không thể hoàn tác.
            </ConfirmDialog>
        </>
    );
}

describe('ConfirmDialog', () => {
    it('renders nothing while closed', () => {
        render(<Harness />);
        expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    });

    it('opens as a labelled modal alertdialog with focus on the cancel button', async () => {
        const user = userEvent.setup();
        render(<Harness />);

        await user.click(screen.getByRole('button', { name: 'Mở hộp thoại' }));

        const dialog = screen.getByRole('alertdialog', { name: 'Xoá mục này?' });
        expect(dialog).toHaveAttribute('aria-modal', 'true');
        expect(dialog).toHaveAccessibleDescription('Không thể hoàn tác.');
        expect(screen.getByRole('button', { name: 'Huỷ' })).toHaveFocus();
    });

    it('traps Tab and Shift+Tab inside the dialog', async () => {
        const user = userEvent.setup();
        render(<Harness />);
        await user.click(screen.getByRole('button', { name: 'Mở hộp thoại' }));

        await user.tab();
        expect(screen.getByRole('button', { name: 'Xoá vĩnh viễn' })).toHaveFocus();
        await user.tab();
        expect(screen.getByRole('button', { name: 'Huỷ' })).toHaveFocus();
        await user.tab({ shift: true });
        expect(screen.getByRole('button', { name: 'Xoá vĩnh viễn' })).toHaveFocus();
    });

    it('closes on Escape and returns focus to the trigger', async () => {
        const user = userEvent.setup();
        render(<Harness />);
        const trigger = screen.getByRole('button', { name: 'Mở hộp thoại' });
        await user.click(trigger);

        await user.keyboard('{Escape}');

        expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
        expect(trigger).toHaveFocus();
    });

    it('closes when the backdrop is clicked', async () => {
        const user = userEvent.setup();
        const { container } = render(<Harness />);
        await user.click(screen.getByRole('button', { name: 'Mở hộp thoại' }));

        const backdrop = container.ownerDocument.querySelector('[aria-hidden="true"].absolute');
        expect(backdrop).not.toBeNull();
        await user.click(backdrop as Element);

        expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    });

    it('calls onConfirm from the confirm button', async () => {
        const user = userEvent.setup();
        const onConfirm = vi.fn();
        render(<Harness onConfirm={onConfirm} />);
        await user.click(screen.getByRole('button', { name: 'Mở hộp thoại' }));

        await user.click(screen.getByRole('button', { name: 'Xoá vĩnh viễn' }));

        expect(onConfirm).toHaveBeenCalledTimes(1);
    });

    it('while pending, marks both buttons disabled but keeps them focusable, ignores clicks and Escape; shows errors as an alert', async () => {
        const user = userEvent.setup();
        const onConfirmSpy = vi.fn();
        render(<Harness pending error="Không tìm thấy đánh giá" onConfirm={onConfirmSpy} />);
        await user.click(screen.getByRole('button', { name: 'Mở hộp thoại' }));

        const cancel = screen.getByRole('button', { name: 'Huỷ' });
        const confirm = screen.getByRole('button', { name: 'Đang xử lý...' });
        expect(cancel).toHaveAttribute('aria-disabled', 'true');
        expect(confirm).toHaveAttribute('aria-disabled', 'true');
        expect(cancel).toHaveFocus();
        await user.click(confirm);
        expect(confirm).toHaveFocus();
        expect(onConfirmSpy).not.toHaveBeenCalled();
        await user.click(cancel);
        expect(screen.getByRole('alertdialog')).toBeInTheDocument();
        expect(screen.getByRole('alert')).toHaveTextContent('Không tìm thấy đánh giá');
        await user.keyboard('{Escape}');
        expect(screen.getByRole('alertdialog')).toBeInTheDocument();
    });
});
