// Auth page tests: signed-in readers go to a safe next page in their locale, others see the form with ?next= kept
import { screen, within } from '@testing-library/react';
import { redirect, usePathname, useRouter, useSearchParams } from 'next/navigation';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { readCurrentUser } from '@/components/layout/current-user';
import { renderWithIntl } from '@/test/intl';
import LoginPage, { generateMetadata as loginMetadata } from '../dang-nhap/page';
import RegisterPage, { generateMetadata as registerMetadata } from '../dang-ky/page';

vi.mock('next/navigation', () => ({
    permanentRedirect: vi.fn(),
    redirect: vi.fn(),
    usePathname: vi.fn(),
    useRouter: vi.fn(),
    useSearchParams: vi.fn(),
}));

vi.mock('@/components/layout/current-user', () => ({
    readCurrentUser: vi.fn(),
}));

vi.mock('@/lib/api/client', () => ({
    apiFetch: vi.fn(),
}));

const lan = { id: 1, email: 'lan@vidu.com', name: 'Lan', role: 'USER' as const };

function props(searchParams: Record<string, string | string[]>, locale: 'vi' | 'en' = 'vi') {
    return { params: Promise.resolve({ locale }), searchParams: Promise.resolve(searchParams) };
}

describe('auth pages', () => {
    beforeEach(() => {
        vi.mocked(useRouter).mockReturnValue({ replace: vi.fn(), refresh: vi.fn() } as unknown as ReturnType<
            typeof useRouter
        >);
        vi.mocked(usePathname).mockReturnValue('/dang-nhap');
        vi.mocked(useSearchParams).mockReturnValue(
            new URLSearchParams() as unknown as ReturnType<typeof useSearchParams>,
        );
        vi.mocked(readCurrentUser).mockResolvedValue(null);
        vi.mocked(redirect).mockImplementation(() => {
            throw new Error('NEXT_REDIRECT');
        });
    });

    it('renders the sign-in page with its heading, form and a sign-up link keeping next', async () => {
        renderWithIntl(await LoginPage(props({ next: '/quan-an/pho-thin' })));

        expect(screen.getByRole('heading', { level: 1, name: 'Chào mừng trở lại' })).toBeInTheDocument();
        expect(screen.getByLabelText('Email')).toBeInTheDocument();
        expect(screen.getByLabelText('Mật khẩu')).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Đăng ký' })).toHaveAttribute(
            'href',
            '/dang-ky?next=%2Fquan-an%2Fpho-thin',
        );
        expect(screen.getByRole('link', { name: 'HàNội Cuisine' })).toHaveAttribute('href', '/');
        expect(redirect).not.toHaveBeenCalled();
    });

    it('renders the sign-up page with its heading and a sign-in link without next by default', async () => {
        renderWithIntl(await RegisterPage(props({})));

        expect(screen.getByRole('heading', { level: 1, name: 'Tạo tài khoản' })).toBeInTheDocument();
        expect(screen.getByLabelText('Tên hiển thị')).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Đăng nhập' })).toHaveAttribute('href', '/dang-nhap');
    });

    it('redirects a signed-in reader to the safe next page', async () => {
        vi.mocked(readCurrentUser).mockResolvedValue(lan);

        await expect(LoginPage(props({ next: '/yeu-thich' }))).rejects.toThrow('NEXT_REDIRECT');
        expect(redirect).toHaveBeenCalledWith('/yeu-thich');
    });

    it.each([['https://evil.example'], ['//evil.example'], ['/dang-ky'], ['/dang-nhap?next=/x']])(
        'redirects a signed-in reader home when next is %s',
        async (next) => {
            vi.mocked(readCurrentUser).mockResolvedValue(lan);

            await expect(RegisterPage(props({ next }))).rejects.toThrow('NEXT_REDIRECT');
            expect(redirect).toHaveBeenCalledWith('/');
        },
    );

    it('ignores an unsafe next when building the switch link', async () => {
        renderWithIntl(await LoginPage(props({ next: 'https://evil.example' })));

        expect(screen.getByRole('link', { name: 'Đăng ký' })).toHaveAttribute('href', '/dang-ky');
    });

    it('offers the English sign-in page with next moved to the English page', async () => {
        vi.mocked(useSearchParams).mockReturnValue(
            new URLSearchParams('next=/quan-an/pho-thin') as unknown as ReturnType<typeof useSearchParams>,
        );
        renderWithIntl(await LoginPage(props({ next: '/quan-an/pho-thin' })));

        const languages = within(screen.getByRole('navigation', { name: 'Ngôn ngữ' }));
        expect(languages.getByRole('link', { name: 'Tiếng Việt' })).toHaveAttribute(
            'href',
            '/dang-nhap?next=%2Fquan-an%2Fpho-thin',
        );
        expect(languages.getByRole('link', { name: 'Tiếng Việt' })).toHaveAttribute('aria-current', 'true');
        expect(languages.getByRole('link', { name: 'English' })).toHaveAttribute(
            'href',
            '/en/dang-nhap?next=%2Fen%2Fquan-an%2Fpho-thin',
        );
    });

    it('offers the Vietnamese sign-up page from English with next moved to the Vietnamese page', async () => {
        vi.mocked(usePathname).mockReturnValue('/en/dang-ky');
        vi.mocked(useSearchParams).mockReturnValue(
            new URLSearchParams('next=/en/yeu-thich') as unknown as ReturnType<typeof useSearchParams>,
        );
        renderWithIntl(await RegisterPage(props({ next: '/en/yeu-thich' }, 'en')), { locale: 'en' });

        const languages = within(screen.getByRole('navigation', { name: 'Language' }));
        expect(languages.getByRole('link', { name: 'Tiếng Việt' })).toHaveAttribute(
            'href',
            '/dang-ky?next=%2Fyeu-thich',
        );
        expect(languages.getByRole('link', { name: 'English' })).toHaveAttribute('aria-current', 'true');
    });

    it('renders the English sign-in page with /en links that keep the full next path', async () => {
        renderWithIntl(await LoginPage(props({ next: '/en/quan-an/pho-thin' }, 'en')), { locale: 'en' });

        expect(screen.getByRole('heading', { level: 1, name: 'Welcome back' })).toBeInTheDocument();
        expect(screen.getByText('Sign in to save restaurants and write reviews.')).toBeInTheDocument();
        expect(screen.getByRole('region', { name: 'Introduction' })).toBeInTheDocument();
        expect(
            screen.getByText('Your session is protected by a secure cookie. You can sign out at any time.'),
        ).toBeInTheDocument();
        expect(screen.getByLabelText('Password')).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Sign up' })).toHaveAttribute(
            'href',
            '/en/dang-ky?next=%2Fen%2Fquan-an%2Fpho-thin',
        );
        expect(screen.getByRole('link', { name: 'HàNội Cuisine' })).toHaveAttribute('href', '/en');
    });

    it('renders the English sign-up page with a sign-in link without next by default', async () => {
        renderWithIntl(await RegisterPage(props({}, 'en')), { locale: 'en' });

        expect(screen.getByRole('heading', { level: 1, name: 'Create an account' })).toBeInTheDocument();
        expect(screen.getByLabelText('Display name')).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Sign in' })).toHaveAttribute('href', '/en/dang-nhap');
    });

    it('redirects a signed-in English reader to the English next page', async () => {
        vi.mocked(readCurrentUser).mockResolvedValue(lan);

        await expect(LoginPage(props({ next: '/en/yeu-thich' }, 'en'))).rejects.toThrow('NEXT_REDIRECT');
        expect(redirect).toHaveBeenCalledWith('/en/yeu-thich');
    });

    it.each([[undefined], ['https://evil.example'], ['/en/dang-ky'], ['/dang-nhap']])(
        'redirects a signed-in English reader to the English home page when next is %s',
        async (next) => {
            vi.mocked(readCurrentUser).mockResolvedValue(lan);

            await expect(RegisterPage(props(next ? { next } : {}, 'en'))).rejects.toThrow('NEXT_REDIRECT');
            expect(redirect).toHaveBeenCalledWith('/en');
        },
    );
});

describe('auth page metadata', () => {
    beforeEach(() => {
        vi.stubEnv('SITE_URL', 'https://hanoicuisine.test');
    });

    it('keeps both pages out of the index with localized titles, canonical and hreflang', async () => {
        const login = await loginMetadata({ params: Promise.resolve({ locale: 'vi' }) });
        expect(login.title).toBe('Đăng nhập');
        expect(login.robots).toEqual({ index: false, follow: true });
        expect(login.alternates?.canonical).toBe('https://hanoicuisine.test/dang-nhap');

        const register = await registerMetadata({ params: Promise.resolve({ locale: 'en' }) });
        expect(register.title).toBe('Sign up');
        expect(register.description).toBe(
            'Create a free HàNội Cuisine account to save favourite restaurants and write reviews.',
        );
        expect(register.robots).toEqual({ index: false, follow: true });
        expect(register.alternates?.canonical).toBe('https://hanoicuisine.test/en/dang-ky');
        expect(register.alternates?.languages).toEqual({
            vi: 'https://hanoicuisine.test/dang-ky',
            en: 'https://hanoicuisine.test/en/dang-ky',
            'x-default': 'https://hanoicuisine.test/dang-ky',
        });
    });
});
