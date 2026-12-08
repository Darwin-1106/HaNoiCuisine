// Auth page tests: signed-in readers are redirected to a safe next page, others see the form with ?next= kept
import { render, screen } from '@testing-library/react';
import { redirect, useRouter } from 'next/navigation';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { readCurrentUser } from '@/components/layout/current-user';
import LoginPage from '../dang-nhap/page';
import RegisterPage from '../dang-ky/page';

vi.mock('next/navigation', () => ({
    redirect: vi.fn(),
    useRouter: vi.fn(),
}));

vi.mock('@/components/layout/current-user', () => ({
    readCurrentUser: vi.fn(),
}));

vi.mock('@/lib/api/client', () => ({
    apiFetch: vi.fn(),
}));

const lan = { id: 1, email: 'lan@vidu.com', name: 'Lan', role: 'USER' as const };

function props(searchParams: Record<string, string | string[]>) {
    return { searchParams: Promise.resolve(searchParams) };
}

describe('auth pages', () => {
    beforeEach(() => {
        vi.mocked(useRouter).mockReturnValue({ replace: vi.fn(), refresh: vi.fn() } as unknown as ReturnType<
            typeof useRouter
        >);
        vi.mocked(readCurrentUser).mockResolvedValue(null);
        vi.mocked(redirect).mockImplementation(() => {
            throw new Error('NEXT_REDIRECT');
        });
    });

    it('renders the sign-in page with its heading, form and a sign-up link keeping next', async () => {
        render(await LoginPage(props({ next: '/quan-an/pho-thin' })));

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
        render(await RegisterPage(props({})));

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
        render(await LoginPage(props({ next: 'https://evil.example' })));

        expect(screen.getByRole('link', { name: 'Đăng ký' })).toHaveAttribute('href', '/dang-ky');
    });
});
