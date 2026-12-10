// Sign-up form tests: limits mirroring the API, the exact API call, localized 409 and 429 messages, redirect and English UI
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useRouter } from 'next/navigation';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiFetch } from '@/lib/api/client';
import { ApiError } from '@/lib/api/errors';
import { renderWithIntl } from '@/test/intl';
import { testMessages } from '@/test/messages';
import { RegisterForm } from '../_components/register-form';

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
    vi: { name: 'Tên hiển thị', email: 'Email', password: 'Mật khẩu', submit: 'Tạo tài khoản' },
    en: { name: 'Display name', email: 'Email', password: 'Password', submit: 'Create account' },
};

async function fill(name: string, email: string, password: string, locale: 'vi' | 'en' = 'vi') {
    const user = userEvent.setup();
    const text = labels[locale];
    for (const [label, value] of [
        [text.name, name],
        [text.email, email],
        [text.password, password],
    ]) {
        if (value) {
            await user.click(screen.getByLabelText(label));
            await user.paste(value);
        }
    }
    await user.click(screen.getByRole('button', { name: text.submit }));
}

describe('RegisterForm', () => {
    beforeEach(() => {
        vi.mocked(useRouter).mockReturnValue(router as unknown as ReturnType<typeof useRouter>);
        vi.mocked(apiFetch).mockResolvedValue({ user: { id: 2, name: 'Lan' } });
    });

    it('shows the helpers from the design', () => {
        renderWithIntl(<RegisterForm next="/" />);

        expect(screen.getByLabelText('Email')).toHaveAccessibleDescription('Chúng tôi không chia sẻ email của bạn');
        expect(screen.getByLabelText('Mật khẩu')).toHaveAccessibleDescription('Ít nhất 8 ký tự');
    });

    it('posts the trimmed name and email with the untouched password, then redirects and refreshes', async () => {
        renderWithIntl(<RegisterForm next="/yeu-thich" />);

        await fill('  Lan  ', ' lan@vidu.com ', ' 12345678 ');

        expect(apiFetch).toHaveBeenCalledWith('/auth/register', {
            method: 'POST',
            json: { name: 'Lan', email: 'lan@vidu.com', password: ' 12345678 ' },
        });
        expect(router.replace).toHaveBeenCalledWith('/yeu-thich');
        expect(router.refresh).toHaveBeenCalled();
    });

    it('never redirects outside the site even if next is unsafe', async () => {
        renderWithIntl(<RegisterForm next="https://evil.example" />);

        await fill('Lan', 'lan@vidu.com', '12345678');

        expect(router.replace).toHaveBeenCalledWith('/');
    });

    it('accepts the boundary lengths 8 and 128 for the password and 100 for the name', async () => {
        const { unmount } = renderWithIntl(<RegisterForm next="/" />);
        await fill('a'.repeat(100), 'lan@vidu.com', '12345678');
        expect(apiFetch).toHaveBeenCalledTimes(1);
        unmount();

        renderWithIntl(<RegisterForm next="/" />);
        await fill('Lan', 'lan@vidu.com', 'p'.repeat(128));
        expect(apiFetch).toHaveBeenCalledTimes(2);
    });

    it.each([
        ['a short password', 'Lan', 'lan@vidu.com', '1234567', 'Mật khẩu', 'Mật khẩu cần ít nhất 8 ký tự.'],
        ['a long password', 'Lan', 'lan@vidu.com', 'p'.repeat(129), 'Mật khẩu', 'Mật khẩu tối đa 128 ký tự.'],
        ['a blank name', '   ', 'lan@vidu.com', '12345678', 'Tên hiển thị', 'Vui lòng nhập tên hiển thị.'],
        ['a long name', 'a'.repeat(101), 'lan@vidu.com', '12345678', 'Tên hiển thị', 'Tên hiển thị tối đa 100 ký tự.'],
        ['a long email', 'Lan', `${'a'.repeat(192)}@vidu.com`, '12345678', 'Email', 'Email tối đa 200 ký tự.'],
    ])('rejects %s before calling the API', async (_case, name, email, password, label, message) => {
        renderWithIntl(<RegisterForm next="/" />);

        await fill(name, email, password);

        const field = screen.getByLabelText(label);
        expect(field).toHaveAccessibleDescription(message);
        expect(field).toHaveAttribute('aria-invalid', 'true');
        expect(field).toHaveFocus();
        expect(apiFetch).not.toHaveBeenCalled();
    });

    it('marks the email and shows the catalogue message when it is already registered', async () => {
        vi.mocked(apiFetch).mockRejectedValue(new ApiError(409, 'Raw API text'));
        renderWithIntl(<RegisterForm next="/" />);

        await fill('Lan', 'lan@vidu.com', '12345678');

        expect(await screen.findByRole('alert')).toHaveTextContent(errors.emailTaken);
        const email = screen.getByLabelText('Email');
        expect(email).toHaveAccessibleDescription('Email này đã có tài khoản. Hãy đăng nhập hoặc dùng email khác.');
        expect(email).toHaveAttribute('aria-invalid', 'true');
        expect(email).toHaveFocus();
        expect(router.replace).not.toHaveBeenCalled();
    });

    it.each([
        [429, errors.tooManyRegistrations],
        [403, errors.forbidden],
        [503, errors.generic],
    ])('shows the catalogue message for %i instead of the raw API text', async (status, message) => {
        vi.mocked(apiFetch).mockRejectedValue(new ApiError(status, 'Raw API text'));
        renderWithIntl(<RegisterForm next="/" />);

        await fill('Lan', 'lan@vidu.com', '12345678');

        expect(await screen.findByRole('alert')).toHaveTextContent(message);
        expect(screen.queryByText('Raw API text')).not.toBeInTheDocument();
    });

    it('shows the connection message when the request fails without a response', async () => {
        vi.mocked(apiFetch).mockRejectedValue(new TypeError('Failed to fetch'));
        renderWithIntl(<RegisterForm next="/" />);

        await fill('Lan', 'lan@vidu.com', '12345678');

        expect(await screen.findByRole('alert')).toHaveTextContent(errors.network);
    });

    it('maps API field errors for every field to Vietnamese messages', async () => {
        vi.mocked(apiFetch).mockRejectedValue(
            new ApiError(400, 'Dữ liệu không hợp lệ', {
                name: ['Too big'],
                password: ['Too small: expected string to have >=8 characters'],
            }),
        );
        renderWithIntl(<RegisterForm next="/" />);

        await fill('Lan', 'lan@vidu.com', '12345678');

        expect(screen.getByLabelText('Tên hiển thị')).toHaveAccessibleDescription(
            'Tên hiển thị cần từ 1 đến 100 ký tự.',
        );
        expect(screen.getByLabelText('Mật khẩu')).toHaveAccessibleDescription('Mật khẩu cần từ 8 đến 128 ký tự.');
        expect(screen.queryByText(/Too small/)).not.toBeInTheDocument();
    });

    it('renders English labels, helpers and a sign-in link that keeps /en and next', () => {
        renderWithIntl(<RegisterForm next="/en/quan-an" />, { locale: 'en' });

        expect(screen.getByLabelText('Display name')).toHaveAttribute('placeholder', 'Jane Doe');
        expect(screen.getByLabelText('Email')).toHaveAccessibleDescription('We never share your email');
        expect(screen.getByLabelText('Password')).toHaveAccessibleDescription('At least 8 characters');
        expect(screen.getByText('Already have an account?')).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Sign in' })).toHaveAttribute(
            'href',
            '/en/dang-nhap?next=%2Fen%2Fquan-an',
        );
    });

    it.each([
        ['a short password', 'Lan', 'lan@vidu.com', '1234567', 'Password', 'Password must be at least 8 characters.'],
        ['a blank name', '   ', 'lan@vidu.com', '12345678', 'Display name', 'Enter a display name.'],
        [
            'a long name',
            'a'.repeat(101),
            'lan@vidu.com',
            '12345678',
            'Display name',
            'Display name can be at most 100 characters.',
        ],
        [
            'a long email',
            'Lan',
            `${'a'.repeat(192)}@vidu.com`,
            '12345678',
            'Email',
            'Email can be at most 200 characters.',
        ],
    ])('rejects %s with an English message', async (_case, name, email, password, label, message) => {
        renderWithIntl(<RegisterForm next="/en" />, { locale: 'en' });

        await fill(name, email, password, 'en');

        expect(screen.getByLabelText(label)).toHaveAccessibleDescription(message);
        expect(apiFetch).not.toHaveBeenCalled();
    });

    it('shows English API errors and goes to the English home page after signing up', async () => {
        vi.mocked(apiFetch).mockRejectedValueOnce(new ApiError(409, 'Email đã được sử dụng'));
        renderWithIntl(<RegisterForm next="/en" />, { locale: 'en' });

        await fill('Lan', 'lan@vidu.com', '12345678', 'en');

        expect(await screen.findByRole('alert')).toHaveTextContent('This email is already in use.');
        expect(screen.getByLabelText('Email')).toHaveAccessibleDescription(
            'This email already has an account. Sign in or use another email.',
        );

        vi.mocked(apiFetch).mockRejectedValueOnce(
            new ApiError(400, 'Dữ liệu không hợp lệ', { name: ['Too big'], password: ['Too small'] }),
        );
        await userEvent.setup().click(screen.getByRole('button', { name: 'Create account' }));

        expect(await screen.findByText('Display name must be 1 to 100 characters.')).toBeInTheDocument();
        expect(screen.getByLabelText('Password')).toHaveAccessibleDescription('Password must be 8 to 128 characters.');

        await userEvent.setup().click(screen.getByRole('button', { name: 'Create account' }));

        expect(router.replace).toHaveBeenLastCalledWith('/en');
        expect(router.refresh).toHaveBeenCalled();
    });
});
