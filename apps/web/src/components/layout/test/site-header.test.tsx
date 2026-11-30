// Site header tests: navigation links, current page marker and the small-screen menu toggle
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { usePathname } from 'next/navigation';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SiteHeader } from '../site-header';

vi.mock('next/navigation', () => ({
    usePathname: vi.fn(),
}));

const pathname = vi.mocked(usePathname);

describe('SiteHeader', () => {
    beforeEach(() => {
        pathname.mockReturnValue('/');
    });

    it('links the logo to the home page', () => {
        render(<SiteHeader />);

        expect(screen.getByRole('link', { name: 'HaNoiCuisine' })).toHaveAttribute('href', '/');
    });

    it('renders every main section and the sign-in link in order', () => {
        render(<SiteHeader />);

        const nav = screen.getByRole('navigation', { name: 'Điều hướng chính' });
        const links = Array.from(nav.querySelectorAll('a')).map((a) => [a.textContent, a.getAttribute('href')]);
        expect(links).toEqual([
            ['Quán ăn', '/quan-an'],
            ['Món theo mùa', '/mon-theo-mua'],
            ['Công thức', '/cong-thuc'],
            ['Cẩm nang', '/cam-nang'],
            ['Lộ trình', '/lo-trinh'],
            ['Tìm kiếm', '/tim-kiem'],
            ['Đăng nhập', '/dang-nhap'],
        ]);
    });

    it('marks the current section, including its detail pages', () => {
        pathname.mockReturnValue('/quan-an/pho-thin');

        render(<SiteHeader />);

        expect(screen.getByRole('link', { name: 'Quán ăn' })).toHaveAttribute('aria-current', 'page');
        expect(screen.getByRole('link', { name: 'Công thức' })).not.toHaveAttribute('aria-current');
    });

    it('does not mark a section whose path only shares a prefix', () => {
        pathname.mockReturnValue('/quan-an-moi');

        render(<SiteHeader />);

        expect(screen.getByRole('link', { name: 'Quán ăn' })).not.toHaveAttribute('aria-current');
    });

    it('marks the sign-in link on the sign-in page', () => {
        pathname.mockReturnValue('/dang-nhap');

        render(<SiteHeader />);

        expect(screen.getByRole('link', { name: 'Đăng nhập' })).toHaveAttribute('aria-current', 'page');
    });

    it('opens and closes the menu with the menu button', async () => {
        const user = userEvent.setup();
        render(<SiteHeader />);
        const nav = screen.getByRole('navigation', { name: 'Điều hướng chính' });
        const button = screen.getByRole('button', { name: 'Menu' });

        expect(button).toHaveAttribute('aria-expanded', 'false');
        expect(button).toHaveAttribute('aria-controls', nav.id);
        expect(nav).toHaveClass('hidden');

        await user.click(button);

        expect(button).toHaveAttribute('aria-expanded', 'true');
        expect(button).toHaveTextContent('Đóng');
        expect(nav).toHaveClass('block');
        expect(nav).not.toHaveClass('hidden');

        await user.click(button);

        expect(button).toHaveAttribute('aria-expanded', 'false');
        expect(nav).toHaveClass('hidden');
    });

    it('closes the open menu with the Escape key', async () => {
        const user = userEvent.setup();
        render(<SiteHeader />);
        const button = screen.getByRole('button', { name: 'Menu' });

        await user.click(button);
        await user.keyboard('{Escape}');

        expect(button).toHaveAttribute('aria-expanded', 'false');
    });

    it('returns focus to the menu button when Escape closes the menu from a link', async () => {
        const user = userEvent.setup();
        render(<SiteHeader />);
        const button = screen.getByRole('button', { name: 'Menu' });

        await user.click(button);
        screen.getByRole('link', { name: 'Quán ăn' }).focus();
        await user.keyboard('{Escape}');

        expect(button).toHaveFocus();
    });

    it('leaves focus alone when Escape closes the menu while focus is outside it', async () => {
        const user = userEvent.setup();
        render(<SiteHeader />);
        const button = screen.getByRole('button', { name: 'Menu' });
        const logo = screen.getByRole('link', { name: 'HaNoiCuisine' });

        await user.click(button);
        logo.focus();
        await user.keyboard('{Escape}');

        expect(logo).toHaveFocus();
    });

    it.each(['HaNoiCuisine', 'Cẩm nang', 'Đăng nhập'])(
        'closes the open menu when the %s link is chosen',
        async (name) => {
            const user = userEvent.setup();
            render(<SiteHeader />);
            const button = screen.getByRole('button', { name: 'Menu' });
            const stopNavigation = (event: MouseEvent) => event.preventDefault();
            document.addEventListener('click', stopNavigation);

            await user.click(button);
            await user.click(screen.getByRole('link', { name }));
            document.removeEventListener('click', stopNavigation);

            expect(button).toHaveAttribute('aria-expanded', 'false');
        },
    );
});
