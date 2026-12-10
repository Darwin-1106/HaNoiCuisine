// Delete button tests: confirm before deleting, go back to the list, keep the dialog open with the reason on 409
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DeleteEntityButton } from '../delete-entity-button';

const replace = vi.fn();
const refresh = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ replace, refresh, push: vi.fn() }) }));

const fetchMock = vi.fn();

function reply(status: number, body?: unknown) {
    return new Response(body === undefined ? null : JSON.stringify(body), {
        status,
        headers: body === undefined ? {} : { 'Content-Type': 'application/json' },
    });
}

function renderButton() {
    render(
        <DeleteEntityButton apiPath="/admin/dishes/3" listHref="/admin/mon-an" label="Xoá món" title="Xoá món ăn này?">
            Phở bò sẽ bị xoá vĩnh viễn.
        </DeleteEntityButton>,
    );
}

beforeEach(() => {
    replace.mockClear();
    refresh.mockClear();
    vi.stubGlobal('fetch', fetchMock);
});

describe('DeleteEntityButton', () => {
    it('asks for confirmation and sends nothing when cancelled', async () => {
        const user = userEvent.setup();
        renderButton();

        await user.click(screen.getByRole('button', { name: 'Xoá món' }));
        expect(screen.getByRole('alertdialog', { name: 'Xoá món ăn này?' })).toHaveTextContent('Phở bò sẽ bị xoá');
        await user.click(screen.getByRole('button', { name: 'Huỷ' }));

        expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
        expect(fetchMock).not.toHaveBeenCalled();
    });

    it('sends DELETE with the CSRF header, then returns to the list', async () => {
        fetchMock.mockResolvedValue(reply(204));
        const user = userEvent.setup();
        renderButton();

        await user.click(screen.getByRole('button', { name: 'Xoá món' }));
        await user.click(screen.getByRole('button', { name: 'Xoá vĩnh viễn' }));

        const [url, init] = fetchMock.mock.calls[0];
        expect(url).toBe('/api/v1/admin/dishes/3');
        expect(init.method).toBe('DELETE');
        expect(new Headers(init.headers).get('X-CSRF-Protection')).toBe('1');
        expect(replace).toHaveBeenCalledWith('/admin/mon-an');
        expect(refresh).toHaveBeenCalled();
    });

    it('also returns to the list when the record was already deleted (404)', async () => {
        fetchMock.mockResolvedValue(reply(404, { error: 'Không tìm thấy món ăn' }));
        const user = userEvent.setup();
        renderButton();

        await user.click(screen.getByRole('button', { name: 'Xoá món' }));
        await user.click(screen.getByRole('button', { name: 'Xoá vĩnh viễn' }));

        expect(replace).toHaveBeenCalledWith('/admin/mon-an');
    });

    it('keeps the dialog open and shows why when the record is still in use (409)', async () => {
        fetchMock.mockResolvedValue(reply(409, { error: 'Món ăn đang được sử dụng' }));
        const user = userEvent.setup();
        renderButton();

        await user.click(screen.getByRole('button', { name: 'Xoá món' }));
        await user.click(screen.getByRole('button', { name: 'Xoá vĩnh viễn' }));

        expect(await screen.findByRole('alert')).toHaveTextContent('Món ăn đang được sử dụng');
        expect(screen.getByRole('alertdialog')).toBeInTheDocument();
        expect(replace).not.toHaveBeenCalled();
    });
});
