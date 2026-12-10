// Sign-in form tests: client checks, the exact API call, localized errors per status, field errors, redirect and English UI
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useRouter } from 'next/navigation';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiFetch } from '@/lib/api/client';
import { ApiError } from '@/lib/api/errors';
import { renderWithIntl } from '@/test/intl';
import { testMessages } from '@/test/messages';
import { LoginForm } from '../_components/login-form';

vi.mock('next/navigation', () => ({
    permanentRedirect: vi.fn(),
    redirect: vi.fn(),
    useRouter: vi.fn(),
}));

vi.mock('@/lib/api/client', () => ({
    apiFetch: vi.fn(),
}));

const router = { replace: vi.fn(), refresh: vi.fn() };
const errors = testMessages.vi.auth.errors;

const labels = {
    vi: { email: 'Email', password: 'Mật khẩu', submit: 'Đăng nhập' },
    en: { email: 'Email', password: 'Password', submit: 'Sign in' },
};

async function fill(email: string, password: string, locale: 'vi' | 'en' = 'vi') {
    const user = userEvent.setup();
    if (email) {
        await user.type(screen.getByLabelText(labels[locale].email), email);
    }
    if (password) {
        await user.type(screen.getByLabelText(labels[locale].password), password);
    }
    await user.click(screen.getByRole('button', { name: labels[locale].submit }));
    return user;
}

describe('LoginForm', () => {
    beforeEach(() => {
        vi.mocked(useRouter).mockReturnValue(router as unknown as ReturnType<typeof useRouter>);
        vi.mocked(apiFetch).mockResolvedValue({ user: { id: 1, name: 'Lan' } });
    });

    it('posts the trimmed email and the password, then goes to the next page and refreshes', async () => {
        renderWithIntl(<LoginForm next="/quan-an/pho-thin" />);

        await fill('  lan@vidu.com ', 'mat-khau-1');

        expect(apiFetch).toHaveBeenCalledWith('/auth/login', {
            method: 'POST',
            json: { email: 'lan@vidu.com', password: 'mat-khau-1' },
        });
        expect(router.replace).toHaveBeenCalledWith('/quan-an/pho-thin');
        expect(router.refresh).toHaveBeenCalled();
    });

    it('never redirects outside the site even if next is unsafe', async () => {
        renderWithIntl(<LoginForm next="//evil.example" />);

        await fill('lan@vidu.com', 'mat-khau-1');

        expect(router.replace).toHaveBeenCalledWith('/');
    });

    it('shows Vietnamese errors for empty fields, focuses the first and does not call the API', async () => {
        renderWithIntl(<LoginForm next="/" />);

        await fill('', '');

        const email = screen.getByLabelText('Email');
        expect(email).toHaveAttribute('aria-invalid', 'true');
        expect(email).toHaveAccessibleDescription('Vui lòng nhập email.');
        expect(email).toHaveFocus();
        expect(screen.getByLabelText('Mật khẩu')).toHaveAccessibleDescription('Vui lòng nhập mật khẩu.');
        expect(apiFetch).not.toHaveBeenCalled();
    });

    it('rejects a malformed email before calling the API', async () => {
        renderWithIntl(<LoginForm next="/" />);

        await fill('lan@vidu', 'mat-khau-1');

        expect(screen.getByLabelText('Email')).toHaveAccessibleDescription(
            'Email chưa đúng định dạng, ví dụ ban@vidu.com.',
        );
        expect(apiFetch).not.toHaveBeenCalled();
    });

    it.each([
        [400, errors.invalidData],
        [401, errors.invalidCredentials],
        [403, errors.forbidden],
        [429, errors.tooManyLogins],
        [500, errors.generic],
    ])('shows the catalogue message for %i and stays on the page', async (status, message) => {
        vi.mocked(apiFetch).mockRejectedValue(new ApiError(status, 'Raw API text'));
        renderWithIntl(<LoginForm next="/" />);

        await fill('lan@vidu.com', 'sai-mat-khau');

        expect(await screen.findByRole('alert')).toHaveTextContent(message);
        expect(screen.queryByText('Raw API text')).not.toBeInTheDocument();
        expect(router.replace).not.toHaveBeenCalled();
        expect(screen.getByRole('button', { name: 'Đăng nhập' })).toBeEnabled();
    });

    it('shows a connection message when the request fails without a response', async () => {
        vi.mocked(apiFetch).mockRejectedValue(new TypeError('Failed to fetch'));
        renderWithIntl(<LoginForm next="/" />);

        await fill('lan@vidu.com', 'mat-khau-1');

        expect(await screen.findByRole('alert')).toHaveTextContent(errors.network);
    });

    it('maps API field errors to Vietnamese messages instead of the raw English text', async () => {
        vi.mocked(apiFetch).mockRejectedValue(
            new ApiError(400, 'Dữ liệu không hợp lệ', { email: ['Invalid email address'] }),
        );
        renderWithIntl(<LoginForm next="/" />);

        await fill('lan@vidu.com', 'mat-khau-1');

        const email = screen.getByLabelText('Email');
        expect(email).toHaveAccessibleDescription('Email chưa hợp lệ (tối đa 200 ký tự).');
        expect(screen.queryByText('Invalid email address')).not.toBeInTheDocument();
    });

    it('renders English labels, errors and a sign-up link that keeps /en and next', async () => {
        renderWithIntl(<LoginForm next="/en/quan-an" />, { locale: 'en' });

        expect(screen.getByLabelText('Email')).toHaveAttribute('placeholder', 'you@example.com');
        expect(screen.getByRole('button', { name: 'Show password' })).toBeInTheDocument();
        expect(screen.getByText("Don't have an account?")).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Sign up' })).toHaveAttribute(
            'href',
            '/en/dang-ky?next=%2Fen%2Fquan-an',
        );

        await fill('lan@vidu', '', 'en');

        expect(screen.getByLabelText('Email')).toHaveAccessibleDescription(
            'Enter a valid email, for example you@example.com.',
        );
        expect(screen.getByLabelText('Password')).toHaveAccessibleDescription('Enter your password.');
        expect(apiFetch).not.toHaveBeenCalled();
    });

    it('shows the English message for wrong credentials and maps API field errors to English', async () => {
        vi.mocked(apiFetch).mockRejectedValueOnce(new ApiError(401, 'Email hoặc mật khẩu không đúng'));
        renderWithIntl(<LoginForm next="/en" />, { locale: 'en' });

        const user = await fill('lan@vidu.com', 'sai-mat-khau', 'en');

        expect(await screen.findByRole('alert')).toHaveTextContent('Incorrect email or password.');
        expect(screen.queryByText('Email hoặc mật khẩu không đúng')).not.toBeInTheDocument();

        vi.mocked(apiFetch).mockRejectedValueOnce(
            new ApiError(400, 'Dữ liệu không hợp lệ', { email: ['Invalid email address'], password: ['Too big'] }),
        );
        await user.click(screen.getByRole('button', { name: 'Sign in' }));

        expect(await screen.findByText('Enter a valid email (at most 200 characters).')).toBeInTheDocument();
        expect(screen.getByLabelText('Password')).toHaveAccessibleDescription('Password is not valid.');
    });

    it('goes to the English next page, or the English home page when next is unsafe', async () => {
        const { unmount } = renderWithIntl(<LoginForm next="/en/yeu-thich" />, { locale: 'en' });
        await fill('lan@vidu.com', 'mat-khau-1', 'en');
        expect(router.replace).toHaveBeenLastCalledWith('/en/yeu-thich');
        unmount();

        renderWithIntl(<LoginForm next="//evil.example" />, { locale: 'en' });
        await fill('lan@vidu.com', 'mat-khau-1', 'en');
        expect(router.replace).toHaveBeenLastCalledWith('/en');
    });

    it('toggles the password visibility', async () => {
        const user = userEvent.setup();
        renderWithIntl(<LoginForm next="/" />);
        const password = screen.getByLabelText('Mật khẩu');
        const toggle = screen.getByRole('button', { name: 'Hiện mật khẩu' });

        expect(password).toHaveAttribute('type', 'password');
        await user.click(toggle);
        expect(password).toHaveAttribute('type', 'text');
        expect(toggle).toHaveAttribute('aria-pressed', 'true');
        await user.click(toggle);
        expect(password).toHaveAttribute('type', 'password');
    });
});
