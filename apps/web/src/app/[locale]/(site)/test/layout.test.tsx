// Site layout tests: skip link, main landmark, footer, only the reader's name and role reach the header, English shell
import { screen } from '@testing-library/react';
import { usePathname } from 'next/navigation';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { readCurrentUser } from '@/components/layout/current-user';
import { SiteHeader } from '@/components/layout/site-header';
import { setServerLocale } from '@/test/next-intl-server';
import { renderWithIntl } from '@/test/intl';
import SiteLayout from '../layout';

vi.mock('next/navigation', () => ({
    usePathname: vi.fn(),
    useRouter: vi.fn(),
    redirect: vi.fn(),
    permanentRedirect: vi.fn(),
}));

vi.mock('@/components/layout/current-user', () => ({
    readCurrentUser: vi.fn(),
}));

vi.mock('@/components/layout/site-header', () => ({
    SiteHeader: vi.fn(() => <header>Đầu trang</header>),
}));

describe('SiteLayout', () => {
    beforeEach(() => {
        vi.mocked(usePathname).mockReturnValue('/');
        vi.mocked(SiteHeader).mockImplementation(() => <header>Đầu trang</header>);
    });

    it('renders the skip link, main content and footer', async () => {
        vi.mocked(readCurrentUser).mockResolvedValue(null);

        renderWithIntl(await SiteLayout({ children: <p>Nội dung</p> }));

        expect(screen.getByRole('link', { name: 'Bỏ qua đến nội dung' })).toHaveAttribute('href', '#noi-dung');
        expect(screen.getByRole('main')).toHaveAttribute('id', 'noi-dung');
        expect(screen.getByRole('main')).toHaveTextContent('Nội dung');
        expect(screen.getByRole('contentinfo')).toBeInTheDocument();
        expect(vi.mocked(SiteHeader).mock.calls[0][0]).toEqual({ user: null });
    });

    it('passes only the name and role of the signed-in reader to the header', async () => {
        vi.mocked(readCurrentUser).mockResolvedValue({ id: 7, email: 'lan@vidu.com', name: 'Lan', role: 'ADMIN' });

        renderWithIntl(await SiteLayout({ children: null }));

        expect(vi.mocked(SiteHeader).mock.calls[0][0]).toEqual({ user: { name: 'Lan', role: 'ADMIN' } });
    });

    it('translates the skip link and footer on English pages', async () => {
        vi.mocked(readCurrentUser).mockResolvedValue(null);
        setServerLocale('en');

        renderWithIntl(await SiteLayout({ children: <p>Content</p> }), { locale: 'en' });

        expect(screen.getByRole('link', { name: 'Skip to content' })).toHaveAttribute('href', '#noi-dung');
        expect(screen.getByRole('contentinfo')).toHaveTextContent('A personal project about Hanoi food.');
        expect(screen.getAllByRole('main')).toHaveLength(1);
    });
});
