// Site header tests: logo, section nav with active marker, search, sign-in or account menu, and the menu drawer
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { usePathname, useRouter } from 'next/navigation';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiFetch } from '@/lib/api/client';
import { SiteHeader } from '../site-header';

vi.mock('next/navigation', () => ({
    usePathname: vi.fn(),
    useRouter: vi.fn(),
}));

vi.mock('@/lib/api/client', () => ({
    apiFetch: vi.fn(),
}));

const pathname = vi.mocked(usePathname);
const router = { replace: vi.fn(), refresh: vi.fn(), push: vi.fn() };

function stopNavigation(event: MouseEvent) {
    event.preventDefault();
}

describe('SiteHeader', () => {
    beforeEach(() => {
        pathname.mockReturnValue('/quan-an');
        vi.mocked(useRouter).mockReturnValue(router as unknown as ReturnType<typeof useRouter>);
        vi.mocked(apiFetch).mockResolvedValue(undefined);
    });

    it('links the logo with the HàNội Cuisine wordmark to the home page', () => {
        render(<SiteHeader />);

        expect(screen.getByRole('link', { name: 'HàNội Cuisine' })).toHaveAttribute('href', '/');
    });

    it('renders the six sections in design order on inner pages', () => {
        render(<SiteHeader />);

        const nav = screen.getByRole('navigation', { name: 'Điều hướng chính' });
        const links = within(nav)
            .getAllByRole('link')
            .map((a) => [a.textContent, a.getAttribute('href')]);
        expect(links).toEqual([
            ['Trang chủ', '/'],
            ['Quán ăn', '/quan-an'],
            ['Món theo mùa', '/mon-theo-mua'],
            ['Công thức', '/cong-thuc'],
            ['Cẩm nang', '/cam-nang'],
            ['Lộ trình 1 ngày', '/lo-trinh'],
        ]);
    });

    it('marks the current section, including its detail pages, and not prefix look-alikes', () => {
        pathname.mockReturnValue('/quan-an/pho-thin');
        const { unmount } = render(<SiteHeader />);
        const nav = screen.getByRole('navigation', { name: 'Điều hướng chính' });

        expect(within(nav).getByRole('link', { name: 'Quán ăn' })).toHaveAttribute('aria-current', 'page');
        expect(within(nav).getByRole('link', { name: 'Trang chủ' })).not.toHaveAttribute('aria-current');
        unmount();

        pathname.mockReturnValue('/quan-an-moi');
        render(<SiteHeader />);
        expect(screen.getByRole('link', { name: 'Quán ăn' })).not.toHaveAttribute('aria-current');
    });

    it('links the search icon button to the search page', () => {
        render(<SiteHeader />);

        expect(screen.getByRole('link', { name: 'Tìm kiếm' })).toHaveAttribute('href', '/tim-kiem');
    });

    it('hides the section nav on the home page and keeps the menu button', () => {
        pathname.mockReturnValue('/');
        render(<SiteHeader />);

        expect(screen.queryByRole('navigation', { name: 'Điều hướng chính' })).not.toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Mở menu' })).toBeInTheDocument();
    });

    it('shows a sign-in link that returns to the current page when signed out', () => {
        pathname.mockReturnValue('/quan-an/pho-thin');
        render(<SiteHeader />);

        expect(screen.getByRole('link', { name: 'Đăng nhập' })).toHaveAttribute(
            'href',
            '/dang-nhap?next=%2Fquan-an%2Fpho-thin',
        );
    });

    it('shows the account button with the name instead of sign-in when signed in', () => {
        render(<SiteHeader user={{ name: 'Lan', role: 'USER' }} />);

        expect(screen.queryByRole('link', { name: 'Đăng nhập' })).not.toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Tài khoản Lan' })).toHaveAttribute('aria-haspopup', 'menu');
    });

    it('opens the drawer with every link, search and sign-in, and moves focus to close', async () => {
        const user = userEvent.setup();
        render(<SiteHeader />);
        const button = screen.getByRole('button', { name: 'Mở menu' });

        expect(button).toHaveAttribute('aria-expanded', 'false');
        await user.click(button);

        const dialog = screen.getByRole('dialog', { name: 'Menu' });
        expect(button).toHaveAttribute('aria-expanded', 'true');
        expect(button).toHaveAttribute('aria-controls', dialog.id);
        const menu = within(dialog).getByRole('navigation', { name: 'Menu chính' });
        expect(
            within(menu)
                .getAllByRole('link')
                .map((a) => a.textContent?.replace(/^\d+/, '')),
        ).toEqual(['Trang chủ', 'Quán ăn', 'Món theo mùa', 'Công thức', 'Cẩm nang', 'Lộ trình 1 ngày', 'Tìm kiếm']);
        expect(within(menu).getByRole('link', { name: /Quán ăn/ })).toHaveAttribute('aria-current', 'page');
        expect(within(dialog).getByRole('link', { name: 'Đăng nhập' })).toHaveAttribute(
            'href',
            '/dang-nhap?next=%2Fquan-an',
        );
        expect(within(dialog).getByRole('button', { name: 'Đóng menu' })).toHaveFocus();
    });

    it('closes the drawer with Escape and returns focus to the menu button', async () => {
        const user = userEvent.setup();
        render(<SiteHeader />);
        const button = screen.getByRole('button', { name: 'Mở menu' });

        await user.click(button);
        await user.keyboard('{Escape}');

        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
        expect(button).toHaveAttribute('aria-expanded', 'false');
        expect(button).toHaveFocus();
    });

    it('closes the drawer with the close button and the overlay, returning focus', async () => {
        const user = userEvent.setup();
        render(<SiteHeader />);
        const button = screen.getByRole('button', { name: 'Mở menu' });

        await user.click(button);
        await user.click(screen.getByRole('button', { name: 'Đóng menu' }));
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
        expect(button).toHaveFocus();

        await user.click(button);
        await user.click(screen.getByTestId('menu-overlay'));
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
        expect(button).toHaveFocus();
    });

    it('closes the drawer when a link is chosen', async () => {
        const user = userEvent.setup();
        render(<SiteHeader />);
        document.addEventListener('click', stopNavigation);

        await user.click(screen.getByRole('button', { name: 'Mở menu' }));
        await user.click(within(screen.getByRole('dialog')).getByRole('link', { name: /Cẩm nang/ }));
        document.removeEventListener('click', stopNavigation);

        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    it('keeps Tab focus inside the open drawer', async () => {
        const user = userEvent.setup();
        render(<SiteHeader />);

        await user.click(screen.getByRole('button', { name: 'Mở menu' }));
        const dialog = screen.getByRole('dialog');
        const first = within(dialog).getByRole('link', { name: 'HàNội Cuisine' });
        const signIn = within(dialog).getByRole('link', { name: 'Đăng nhập' });

        signIn.focus();
        await user.tab();
        expect(first).toHaveFocus();
        await user.tab({ shift: true });
        expect(signIn).toHaveFocus();
    });

    it('locks page scroll while the drawer is open', async () => {
        const user = userEvent.setup();
        render(<SiteHeader />);

        await user.click(screen.getByRole('button', { name: 'Mở menu' }));
        expect(document.body.style.overflow).toBe('hidden');
        await user.keyboard('{Escape}');
        expect(document.body.style.overflow).toBe('');
    });

    it('shows favorites, admin for admins and sign-out in the drawer when signed in', async () => {
        const user = userEvent.setup();
        render(<SiteHeader user={{ name: 'Minh', role: 'ADMIN' }} />);

        await user.click(screen.getByRole('button', { name: 'Mở menu' }));
        const dialog = screen.getByRole('dialog');

        expect(dialog).toHaveTextContent('Xin chào, Minh');
        expect(within(dialog).getByRole('link', { name: 'Yêu thích' })).toHaveAttribute('href', '/yeu-thich');
        expect(within(dialog).getByRole('link', { name: 'Quản trị' })).toHaveAttribute('href', '/admin');
        expect(within(dialog).queryByRole('link', { name: 'Đăng nhập' })).not.toBeInTheDocument();
    });

    it('hides the admin link in the drawer for a regular reader', async () => {
        const user = userEvent.setup();
        render(<SiteHeader user={{ name: 'Lan', role: 'USER' }} />);

        await user.click(screen.getByRole('button', { name: 'Mở menu' }));

        expect(within(screen.getByRole('dialog')).queryByRole('link', { name: 'Quản trị' })).not.toBeInTheDocument();
    });

    it('signs out from the drawer, then goes home and refreshes', async () => {
        const user = userEvent.setup();
        render(<SiteHeader user={{ name: 'Lan', role: 'USER' }} />);

        await user.click(screen.getByRole('button', { name: 'Mở menu' }));
        await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Đăng xuất' }));

        expect(apiFetch).toHaveBeenCalledWith('/auth/logout', { method: 'POST' });
        expect(router.replace).toHaveBeenCalledWith('/');
        expect(router.refresh).toHaveBeenCalled();
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
});
