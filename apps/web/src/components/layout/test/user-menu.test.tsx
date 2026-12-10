// Account menu tests: menu items by role, keyboard support, focus return and sign-out success or failure
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useRouter } from 'next/navigation';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiFetch } from '@/lib/api/client';
import { ApiError } from '@/lib/api/errors';
import { renderWithIntl } from '@/test/intl';
import { testMessages } from '@/test/messages';
import { UserMenu } from '../user-menu';

vi.mock('next/navigation', () => ({
    usePathname: vi.fn(),
    useRouter: vi.fn(),
    redirect: vi.fn(),
    permanentRedirect: vi.fn(),
}));

vi.mock('@/lib/api/client', () => ({
    apiFetch: vi.fn(),
}));

const router = { replace: vi.fn(), refresh: vi.fn() };

describe('UserMenu', () => {
    beforeEach(() => {
        vi.mocked(useRouter).mockReturnValue(router as unknown as ReturnType<typeof useRouter>);
        vi.mocked(apiFetch).mockResolvedValue(undefined);
    });

    it('opens a menu with favorites and sign-out for a reader, focusing the first item', async () => {
        const user = userEvent.setup();
        renderWithIntl(<UserMenu user={{ name: 'Lan', role: 'USER' }} />);
        const button = screen.getByRole('button', { name: 'Tài khoản Lan' });

        expect(button).toHaveAttribute('aria-expanded', 'false');
        await user.click(button);

        const menu = screen.getByRole('menu', { name: 'Tài khoản' });
        expect(button).toHaveAttribute('aria-expanded', 'true');
        expect(button).toHaveAttribute('aria-controls', menu.id);
        const items = screen.getAllByRole('menuitem');
        expect(items.map((item) => item.textContent)).toEqual(['Yêu thích', 'Đăng xuất']);
        expect(items[0]).toHaveAttribute('href', '/yeu-thich');
        expect(items[0]).toHaveFocus();
    });

    it('adds the admin entry for an admin', async () => {
        const user = userEvent.setup();
        renderWithIntl(<UserMenu user={{ name: 'Minh', role: 'ADMIN' }} />);

        await user.click(screen.getByRole('button', { name: 'Tài khoản Minh' }));

        expect(screen.getByRole('menuitem', { name: 'Quản trị' })).toHaveAttribute('href', '/admin');
    });

    it('moves through items with the arrow, Home and End keys', async () => {
        const user = userEvent.setup();
        renderWithIntl(<UserMenu user={{ name: 'Minh', role: 'ADMIN' }} />);

        await user.click(screen.getByRole('button', { name: 'Tài khoản Minh' }));
        const [favorites, admin, logout] = screen.getAllByRole('menuitem');

        await user.keyboard('{ArrowDown}');
        expect(admin).toHaveFocus();
        await user.keyboard('{ArrowDown}{ArrowDown}');
        expect(favorites).toHaveFocus();
        await user.keyboard('{ArrowUp}');
        expect(logout).toHaveFocus();
        await user.keyboard('{Home}');
        expect(favorites).toHaveFocus();
        await user.keyboard('{End}');
        expect(logout).toHaveFocus();
    });

    it('opens from the keyboard with ArrowDown and closes with Escape, returning focus', async () => {
        const user = userEvent.setup();
        renderWithIntl(<UserMenu user={{ name: 'Lan', role: 'USER' }} />);
        const button = screen.getByRole('button', { name: 'Tài khoản Lan' });

        button.focus();
        await user.keyboard('{ArrowDown}');
        expect(screen.getByRole('menu')).toBeInTheDocument();

        await user.keyboard('{Escape}');
        expect(screen.queryByRole('menu')).not.toBeInTheDocument();
        expect(button).toHaveFocus();
    });

    it('closes when clicking outside', async () => {
        const user = userEvent.setup();
        renderWithIntl(
            <>
                <UserMenu user={{ name: 'Lan', role: 'USER' }} />
                <p>Bên ngoài</p>
            </>,
        );

        await user.click(screen.getByRole('button', { name: 'Tài khoản Lan' }));
        await user.click(screen.getByText('Bên ngoài'));

        expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    });

    it('signs out through the API, then goes home and refreshes', async () => {
        const user = userEvent.setup();
        renderWithIntl(<UserMenu user={{ name: 'Lan', role: 'USER' }} />);

        await user.click(screen.getByRole('button', { name: 'Tài khoản Lan' }));
        await user.click(screen.getByRole('menuitem', { name: 'Đăng xuất' }));

        expect(apiFetch).toHaveBeenCalledWith('/auth/logout', { method: 'POST' });
        expect(router.replace).toHaveBeenCalledWith('/');
        expect(router.refresh).toHaveBeenCalled();
        expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    });

    it('keeps the menu open with an alert when sign-out fails', async () => {
        vi.mocked(apiFetch).mockRejectedValue(new ApiError(500, 'Lỗi máy chủ'));
        const user = userEvent.setup();
        renderWithIntl(<UserMenu user={{ name: 'Lan', role: 'USER' }} />);

        await user.click(screen.getByRole('button', { name: 'Tài khoản Lan' }));
        await user.click(screen.getByRole('menuitem', { name: 'Đăng xuất' }));

        expect(await screen.findByRole('alert')).toHaveTextContent(testMessages.vi.layout.account.signOutError);
        expect(router.replace).not.toHaveBeenCalled();
        expect(router.refresh).not.toHaveBeenCalled();
        expect(screen.getByRole('menuitem', { name: 'Đăng xuất' })).toBeEnabled();
    });

    it('labels the menu in English, links favorites under /en and keeps the admin link unprefixed', async () => {
        const user = userEvent.setup();
        renderWithIntl(<UserMenu user={{ name: 'Minh', role: 'ADMIN' }} />, { locale: 'en' });

        await user.click(screen.getByRole('button', { name: 'Account for Minh' }));

        expect(screen.getByRole('menu', { name: 'Account' })).toBeInTheDocument();
        expect(screen.getAllByRole('menuitem').map((item) => item.textContent)).toEqual([
            'Favourites',
            'Admin',
            'Sign out',
        ]);
        expect(screen.getByRole('menuitem', { name: 'Favourites' })).toHaveAttribute('href', '/en/yeu-thich');
        expect(screen.getByRole('menuitem', { name: 'Admin' })).toHaveAttribute('href', '/admin');
    });

    it('signs out to the English home page and shows the English error on failure', async () => {
        const user = userEvent.setup();
        renderWithIntl(<UserMenu user={{ name: 'Lan', role: 'USER' }} />, { locale: 'en' });

        await user.click(screen.getByRole('button', { name: 'Account for Lan' }));
        await user.click(screen.getByRole('menuitem', { name: 'Sign out' }));
        expect(router.replace).toHaveBeenCalledWith('/en');

        vi.mocked(apiFetch).mockRejectedValue(new ApiError(500, 'Lỗi máy chủ'));
        await user.click(screen.getByRole('button', { name: 'Account for Lan' }));
        await user.click(screen.getByRole('menuitem', { name: 'Sign out' }));
        expect(await screen.findByRole('alert')).toHaveTextContent("Couldn't sign out. Please try again.");
    });
});
