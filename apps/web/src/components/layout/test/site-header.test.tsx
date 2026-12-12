// Site header tests: logo, section nav, language switcher, search, sign-in or account menu, menu drawer, both locales
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiFetch } from '@/lib/api/client';
import { renderWithIntl } from '@/test/intl';
import { SiteHeader } from '../site-header';

vi.mock('next/navigation', () => ({
    usePathname: vi.fn(),
    useRouter: vi.fn(),
    useSearchParams: vi.fn(),
    redirect: vi.fn(),
    permanentRedirect: vi.fn(),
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
        vi.mocked(useSearchParams).mockReturnValue(
            new URLSearchParams() as unknown as ReturnType<typeof useSearchParams>,
        );
        vi.mocked(useRouter).mockReturnValue(router as unknown as ReturnType<typeof useRouter>);
        vi.mocked(apiFetch).mockResolvedValue(undefined);
    });

    it('links the logo with the HàNội Cuisine wordmark to the home page', () => {
        renderWithIntl(<SiteHeader />);

        expect(screen.getByRole('link', { name: 'HàNội Cuisine' })).toHaveAttribute('href', '/');
    });

    it('renders the six sections in design order on inner pages', () => {
        renderWithIntl(<SiteHeader />);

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
        const { unmount } = renderWithIntl(<SiteHeader />);
        const nav = screen.getByRole('navigation', { name: 'Điều hướng chính' });

        expect(within(nav).getByRole('link', { name: 'Quán ăn' })).toHaveAttribute('aria-current', 'page');
        expect(within(nav).getByRole('link', { name: 'Trang chủ' })).not.toHaveAttribute('aria-current');
        unmount();

        pathname.mockReturnValue('/quan-an-moi');
        renderWithIntl(<SiteHeader />);
        expect(screen.getByRole('link', { name: 'Quán ăn' })).not.toHaveAttribute('aria-current');
    });

    it('links the search icon button to the search page', () => {
        renderWithIntl(<SiteHeader />);

        expect(screen.getByRole('link', { name: 'Tìm kiếm' })).toHaveAttribute('href', '/tim-kiem');
    });

    it('hides the section nav on the home page and keeps the menu button', () => {
        pathname.mockReturnValue('/');
        renderWithIntl(<SiteHeader />);

        expect(screen.queryByRole('navigation', { name: 'Điều hướng chính' })).not.toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Mở menu' })).toBeInTheDocument();
    });

    it('shows a sign-in link that returns to the current page when signed out', () => {
        pathname.mockReturnValue('/quan-an/pho-thin');
        renderWithIntl(<SiteHeader />);

        expect(screen.getByRole('link', { name: 'Đăng nhập' })).toHaveAttribute(
            'href',
            '/dang-nhap?next=%2Fquan-an%2Fpho-thin',
        );
    });

    it('keeps the current query in the sign-in link so filters survive signing in', () => {
        vi.mocked(useSearchParams).mockReturnValue(
            new URLSearchParams('district=hoan-kiem&page=2') as unknown as ReturnType<typeof useSearchParams>,
        );
        renderWithIntl(<SiteHeader />);

        expect(screen.getByRole('link', { name: 'Đăng nhập' })).toHaveAttribute(
            'href',
            '/dang-nhap?next=%2Fquan-an%3Fdistrict%3Dhoan-kiem%26page%3D2',
        );
    });

    it('keeps the current query in the drawer sign-in link', async () => {
        const user = userEvent.setup();
        pathname.mockReturnValue('/tim-kiem');
        vi.mocked(useSearchParams).mockReturnValue(
            new URLSearchParams('q=pho') as unknown as ReturnType<typeof useSearchParams>,
        );
        renderWithIntl(<SiteHeader />);

        await user.click(screen.getByRole('button', { name: 'Mở menu' }));

        expect(
            within(screen.getByRole('dialog', { name: 'Menu' })).getByRole('link', { name: 'Đăng nhập' }),
        ).toHaveAttribute('href', '/dang-nhap?next=%2Ftim-kiem%3Fq%3Dpho');
    });

    it('keeps the English page and its query in the sign-in link', () => {
        pathname.mockReturnValue('/tim-kiem');
        vi.mocked(useSearchParams).mockReturnValue(
            new URLSearchParams('q=pho') as unknown as ReturnType<typeof useSearchParams>,
        );
        renderWithIntl(<SiteHeader />, { locale: 'en' });

        expect(screen.getByRole('link', { name: 'Sign in' })).toHaveAttribute(
            'href',
            '/en/dang-nhap?next=%2Fen%2Ftim-kiem%3Fq%3Dpho',
        );
    });

    it('shows the account button with the name instead of sign-in when signed in', () => {
        renderWithIntl(<SiteHeader user={{ name: 'Lan', role: 'USER' }} />);

        expect(screen.queryByRole('link', { name: 'Đăng nhập' })).not.toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Tài khoản Lan' })).toHaveAttribute('aria-haspopup', 'menu');
    });

    it('opens the drawer with every link, search and sign-in, and moves focus to close', async () => {
        const user = userEvent.setup();
        renderWithIntl(<SiteHeader />);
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
        renderWithIntl(<SiteHeader />);
        const button = screen.getByRole('button', { name: 'Mở menu' });

        await user.click(button);
        await user.keyboard('{Escape}');

        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
        expect(button).toHaveAttribute('aria-expanded', 'false');
        expect(button).toHaveFocus();
    });

    it('closes the drawer with the close button and the overlay, returning focus', async () => {
        const user = userEvent.setup();
        renderWithIntl(<SiteHeader />);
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
        renderWithIntl(<SiteHeader />);
        document.addEventListener('click', stopNavigation);

        await user.click(screen.getByRole('button', { name: 'Mở menu' }));
        await user.click(within(screen.getByRole('dialog')).getByRole('link', { name: /Cẩm nang/ }));
        document.removeEventListener('click', stopNavigation);

        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    it('keeps Tab focus inside the open drawer', async () => {
        const user = userEvent.setup();
        renderWithIntl(<SiteHeader />);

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
        renderWithIntl(<SiteHeader />);

        await user.click(screen.getByRole('button', { name: 'Mở menu' }));
        expect(document.body.style.overflow).toBe('hidden');
        await user.keyboard('{Escape}');
        expect(document.body.style.overflow).toBe('');
    });

    it('shows favorites, admin for admins and sign-out in the drawer when signed in', async () => {
        const user = userEvent.setup();
        renderWithIntl(<SiteHeader user={{ name: 'Minh', role: 'ADMIN' }} />);

        await user.click(screen.getByRole('button', { name: 'Mở menu' }));
        const dialog = screen.getByRole('dialog');

        expect(dialog).toHaveTextContent('Xin chào, Minh');
        expect(within(dialog).getByRole('link', { name: 'Yêu thích' })).toHaveAttribute('href', '/yeu-thich');
        expect(within(dialog).getByRole('link', { name: 'Quản trị' })).toHaveAttribute('href', '/admin');
        expect(within(dialog).queryByRole('link', { name: 'Đăng nhập' })).not.toBeInTheDocument();
    });

    it('hides the admin link in the drawer for a regular reader', async () => {
        const user = userEvent.setup();
        renderWithIntl(<SiteHeader user={{ name: 'Lan', role: 'USER' }} />);

        await user.click(screen.getByRole('button', { name: 'Mở menu' }));

        expect(within(screen.getByRole('dialog')).queryByRole('link', { name: 'Quản trị' })).not.toBeInTheDocument();
    });

    it('signs out from the drawer, then goes home and refreshes', async () => {
        const user = userEvent.setup();
        renderWithIntl(<SiteHeader user={{ name: 'Lan', role: 'USER' }} />);

        await user.click(screen.getByRole('button', { name: 'Mở menu' }));
        await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Đăng xuất' }));

        expect(apiFetch).toHaveBeenCalledWith('/auth/logout', { method: 'POST' });
        expect(router.replace).toHaveBeenCalledWith('/');
        expect(router.refresh).toHaveBeenCalled();
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    it('offers both languages for the current page and query, marking Vietnamese as current', () => {
        pathname.mockReturnValue('/quan-an');
        vi.mocked(useSearchParams).mockReturnValue(
            new URLSearchParams('district=hoan-kiem&page=2') as unknown as ReturnType<typeof useSearchParams>,
        );
        renderWithIntl(<SiteHeader />);

        const languages = screen.getByRole('navigation', { name: 'Ngôn ngữ' });
        const vietnamese = within(languages).getByRole('link', { name: 'Tiếng Việt' });
        const english = within(languages).getByRole('link', { name: 'English' });
        expect(vietnamese).toHaveAttribute('href', '/quan-an?district=hoan-kiem&page=2');
        expect(vietnamese).toHaveAttribute('lang', 'vi');
        expect(vietnamese).toHaveAttribute('aria-current', 'true');
        expect(english).toHaveAttribute('href', '/en/quan-an?district=hoan-kiem&page=2');
        expect(english).toHaveAttribute('lang', 'en');
        expect(english).toHaveAttribute('hreflang', 'en');
        expect(english).not.toHaveAttribute('aria-current');
    });

    it('renders the English header on /en pages with prefixed links and the right active section', () => {
        pathname.mockReturnValue('/en/quan-an/pho-thin');
        renderWithIntl(<SiteHeader />, { locale: 'en' });

        const nav = screen.getByRole('navigation', { name: 'Main navigation' });
        expect(
            within(nav)
                .getAllByRole('link')
                .map((a) => [a.textContent, a.getAttribute('href')]),
        ).toEqual([
            ['Home', '/en'],
            ['Restaurants', '/en/quan-an'],
            ['Seasonal dishes', '/en/mon-theo-mua'],
            ['Recipes', '/en/cong-thuc'],
            ['Guides', '/en/cam-nang'],
            ['Day itineraries', '/en/lo-trinh'],
        ]);
        expect(within(nav).getByRole('link', { name: 'Restaurants' })).toHaveAttribute('aria-current', 'page');
        expect(screen.getByRole('link', { name: 'HàNội Cuisine' })).toHaveAttribute('href', '/en');
        expect(screen.getByRole('link', { name: 'Search' })).toHaveAttribute('href', '/en/tim-kiem');
        expect(screen.getByRole('link', { name: 'Sign in' })).toHaveAttribute(
            'href',
            '/en/dang-nhap?next=%2Fen%2Fquan-an%2Fpho-thin',
        );

        const languages = screen.getByRole('navigation', { name: 'Language' });
        expect(within(languages).getByRole('link', { name: 'Tiếng Việt' })).toHaveAttribute(
            'href',
            '/quan-an/pho-thin',
        );
        expect(within(languages).getByRole('link', { name: 'English' })).toHaveAttribute('aria-current', 'true');
    });

    it('treats /en as the English home page', () => {
        pathname.mockReturnValue('/en');
        renderWithIntl(<SiteHeader />, { locale: 'en' });

        expect(screen.queryByRole('navigation', { name: 'Main navigation' })).not.toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Sign in' })).toHaveAttribute('href', '/en/dang-nhap');
        expect(screen.getByRole('link', { name: 'Tiếng Việt' })).toHaveAttribute('href', '/');
    });

    it('shows the language switcher in the drawer and closes the drawer when a language is chosen', async () => {
        const user = userEvent.setup();
        renderWithIntl(<SiteHeader />);
        document.addEventListener('click', stopNavigation);

        await user.click(screen.getByRole('button', { name: 'Mở menu' }));
        const dialog = screen.getByRole('dialog');
        const languages = within(dialog).getByRole('navigation', { name: 'Ngôn ngữ' });
        await user.click(within(languages).getByRole('link', { name: 'English' }));
        document.removeEventListener('click', stopNavigation);

        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    it('translates the drawer, greeting and sign-out in English and keeps the admin link unprefixed', async () => {
        const user = userEvent.setup();
        pathname.mockReturnValue('/en/cam-nang');
        renderWithIntl(<SiteHeader user={{ name: 'Minh', role: 'ADMIN' }} />, { locale: 'en' });

        await user.click(screen.getByRole('button', { name: 'Open menu' }));
        const dialog = screen.getByRole('dialog', { name: 'Menu' });

        expect(within(dialog).getByRole('button', { name: 'Close menu' })).toHaveFocus();
        expect(dialog).toHaveTextContent('Hello, Minh');
        expect(within(dialog).getByRole('link', { name: 'Favourites' })).toHaveAttribute('href', '/en/yeu-thich');
        expect(within(dialog).getByRole('link', { name: 'Admin' })).toHaveAttribute('href', '/admin');
        const menu = within(dialog).getByRole('navigation', { name: 'Main menu' });
        expect(within(menu).getByRole('link', { name: /Guides/ })).toHaveAttribute('aria-current', 'page');

        await user.click(within(dialog).getByRole('button', { name: 'Sign out' }));
        expect(router.replace).toHaveBeenCalledWith('/en');
    });
});
