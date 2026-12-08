// Admin shell and building block tests: mobile menu, sign-out, header action, stat card, table, notice and actions
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AdminShell } from '../admin-shell';
import { DataCell, DataRow, DataTable, PrimaryCell, RatingValue } from '../data-table';
import { FormActions } from '../form-actions';
import { AdminPageHeader, FormCard } from '../layout-blocks';
import { LogoutButton } from '../logout-button';
import { Notice } from '../notice';
import { StatCard } from '../stat-card';

const push = vi.fn();
const refresh = vi.fn();
let pathname = '/admin/quan-an/3';

vi.mock('next/navigation', () => ({
    usePathname: () => pathname,
    useRouter: () => ({ push, refresh }),
}));

const fetchMock = vi.fn();

beforeEach(() => {
    pathname = '/admin/quan-an/3';
    vi.stubGlobal('fetch', fetchMock);
});

describe('AdminShell', () => {
    it('shows the breadcrumb, the active area, the admin name and the content', () => {
        render(
            <AdminShell userName="Lan Quản Trị">
                <p>Nội dung</p>
            </AdminShell>,
        );

        const crumbs = within(screen.getByRole('navigation', { name: 'Vị trí trang' })).getAllByRole('listitem');
        expect(crumbs.map((item) => item.textContent?.replace('/', ''))).toEqual(['Quản trị', 'Quán ăn', 'Sửa']);
        expect(crumbs[2]).toHaveAttribute('aria-current', 'page');
        expect(screen.getByRole('link', { name: 'Quán ăn' })).toHaveAttribute('aria-current', 'page');
        expect(screen.getByRole('link', { name: 'Quận' })).not.toHaveAttribute('aria-current');
        expect(screen.getByText('Lan Quản Trị')).toBeInTheDocument();
        expect(screen.getByRole('main')).toHaveTextContent('Nội dung');
        expect(
            screen.getAllByRole('link').filter((link) => link.getAttribute('href')?.startsWith('/admin')),
        ).toHaveLength(12);
    });

    it('opens the sidebar from the menu button and closes it with Escape, returning focus', async () => {
        const user = userEvent.setup();
        render(<AdminShell userName="A">x</AdminShell>);

        const menu = screen.getByRole('button', { name: 'Mở menu quản trị' });
        expect(menu).toHaveAttribute('aria-expanded', 'false');
        expect(menu).toHaveAttribute('aria-controls', 'admin-sidebar');
        await user.click(menu);
        expect(menu).toHaveAttribute('aria-expanded', 'true');
        expect(document.getElementById('admin-sidebar')).toHaveClass('flex');
        await waitFor(() =>
            expect(document.getElementById('admin-sidebar')).toContainElement(document.activeElement as HTMLElement),
        );

        await user.keyboard('{Escape}');
        expect(menu).toHaveAttribute('aria-expanded', 'false');
        expect(document.getElementById('admin-sidebar')).toHaveClass('hidden');
        expect(menu).toHaveFocus();
    });

    it('opens the drawer as a modal dialog and keeps Tab focus inside it', async () => {
        const user = userEvent.setup();
        render(<AdminShell userName="A">x</AdminShell>);

        await user.click(screen.getByRole('button', { name: 'Mở menu quản trị' }));
        const drawer = screen.getByRole('dialog', { name: 'Menu quản trị' });
        expect(drawer).toHaveAttribute('aria-modal', 'true');
        const links = within(drawer).getAllByRole('link');
        const first = links[0];
        const last = links[links.length - 1];

        last.focus();
        await user.tab();
        expect(first).toHaveFocus();
        await user.tab({ shift: true });
        expect(last).toHaveFocus();
    });
});

describe('LogoutButton', () => {
    it('posts to /auth/logout and goes to the admin sign-in page', async () => {
        const user = userEvent.setup();
        fetchMock.mockResolvedValue(new Response(null, { status: 204 }));
        render(<LogoutButton />);

        await user.click(screen.getByRole('button', { name: 'Đăng xuất' }));

        await waitFor(() => expect(push).toHaveBeenCalledWith('/admin/dang-nhap'));
        expect(fetchMock.mock.calls[0][0]).toBe('/api/v1/auth/logout');
        expect(fetchMock.mock.calls[0][1].method).toBe('POST');
        expect(new Headers(fetchMock.mock.calls[0][1].headers).get('X-CSRF-Protection')).toBe('1');
        expect(refresh).toHaveBeenCalled();
    });

    it('shows an alert and stays when sign-out fails', async () => {
        const user = userEvent.setup();
        fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));
        render(<LogoutButton />);

        await user.click(screen.getByRole('button', { name: 'Đăng xuất' }));

        expect(await screen.findByRole('alert')).toHaveTextContent('Không đăng xuất được, thử lại.');
        expect(push).not.toHaveBeenCalled();
        expect(screen.getByRole('button', { name: 'Đăng xuất' })).toBeEnabled();
    });
});

describe('building blocks', () => {
    it('AdminPageHeader renders the h1, description and primary action link', () => {
        render(
            <AdminPageHeader
                title="Quán ăn"
                description="Tất cả quán"
                action={{ href: '/admin/quan-an/moi', label: 'Thêm quán' }}
            />,
        );
        expect(screen.getByRole('heading', { level: 1, name: 'Quán ăn' })).toBeInTheDocument();
        expect(screen.getByText('Tất cả quán')).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Thêm quán' })).toHaveAttribute('href', '/admin/quan-an/moi');
    });

    it('StatCard formats the value in Vietnamese and links when given a href', () => {
        render(<StatCard label="Món ăn" value={1500} icon="utensils" href="/admin/mon-an" />);
        const link = screen.getByRole('link', { name: /Món ăn/ });
        expect(link).toHaveAttribute('href', '/admin/mon-an');
        expect(link).toHaveTextContent('1.500');
    });

    it('DataTable has a caption, column headers and an empty row spanning all columns', () => {
        render(
            <DataTable
                caption="Danh sách quán"
                columns={[{ label: 'Quán' }, { label: 'Thao tác', srOnly: true }]}
                isEmpty
            >
                <DataRow>
                    <DataCell>không hiện</DataCell>
                </DataRow>
            </DataTable>,
        );
        const table = screen.getByRole('table', { name: 'Danh sách quán' });
        expect(
            within(table)
                .getAllByRole('columnheader')
                .map((cell) => cell.textContent),
        ).toEqual(['Quán', 'Thao tác']);
        expect(within(table).getByRole('cell', { name: 'Chưa có dữ liệu.' })).toHaveAttribute('colspan', '2');
        expect(screen.queryByText('không hiện')).not.toBeInTheDocument();
    });

    it('PrimaryCell links the title and RatingValue labels the score', () => {
        render(
            <table>
                <tbody>
                    <tr>
                        <PrimaryCell
                            title="Phở Thìn"
                            subtitle="/quan-an/pho-thin"
                            href="/admin/quan-an/1"
                            image={{ src: null }}
                        />
                        <td>
                            <RatingValue value={4.5} />
                            <RatingValue value={null} />
                        </td>
                    </tr>
                </tbody>
            </table>,
        );
        expect(screen.getByRole('link', { name: 'Phở Thìn' })).toHaveAttribute('href', '/admin/quan-an/1');
        expect(screen.getByText('/quan-an/pho-thin')).toBeInTheDocument();
        expect(screen.getByRole('img', { name: '4,5 trên 5 sao' })).toBeInTheDocument();
        expect(screen.getByRole('img', { name: 'Chưa có đánh giá' })).toBeInTheDocument();
    });

    it('Notice uses status for success and alert for errors', () => {
        render(
            <>
                <Notice tone="success">Đã lưu.</Notice>
                <Notice tone="error">Slug đã được sử dụng</Notice>
            </>,
        );
        expect(screen.getByRole('status')).toHaveTextContent('Đã lưu.');
        expect(screen.getByRole('alert')).toHaveTextContent('Slug đã được sử dụng');
    });

    it('FormActions disables and relabels submit while pending, and links cancel', () => {
        const { rerender } = render(
            <form>
                <FormCard title="Thông tin">
                    <FormActions pending={false} cancelHref="/admin/tag" />
                </FormCard>
            </form>,
        );
        expect(screen.getByRole('heading', { level: 2, name: 'Thông tin' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Lưu thay đổi' })).toHaveAttribute('type', 'submit');
        expect(screen.getByRole('link', { name: 'Huỷ' })).toHaveAttribute('href', '/admin/tag');

        rerender(
            <form>
                <FormActions pending layout="stack" onCancel={vi.fn()} />
            </form>,
        );
        expect(screen.getByRole('button', { name: 'Đang lưu...' })).toBeDisabled();
        expect(screen.getByRole('button', { name: 'Huỷ' })).toBeDisabled();
    });
});
