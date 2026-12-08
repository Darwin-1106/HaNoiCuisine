// Sign-in form tests: client checks, the exact API call, API messages for 401 and 429, field errors and redirect
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useRouter } from 'next/navigation';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiFetch } from '@/lib/api/client';
import { ApiError } from '@/lib/api/errors';
import { LoginForm } from '../_components/login-form';
import { NETWORK_ERROR } from '../_components/form-alert';

vi.mock('next/navigation', () => ({
    useRouter: vi.fn(),
}));

vi.mock('@/lib/api/client', () => ({
    apiFetch: vi.fn(),
}));

const router = { replace: vi.fn(), refresh: vi.fn() };

async function fill(email: string, password: string) {
    const user = userEvent.setup();
    if (email) {
        await user.type(screen.getByLabelText('Email'), email);
    }
    if (password) {
        await user.type(screen.getByLabelText('Mật khẩu'), password);
    }
    await user.click(screen.getByRole('button', { name: 'Đăng nhập' }));
    return user;
}

describe('LoginForm', () => {
    beforeEach(() => {
        vi.mocked(useRouter).mockReturnValue(router as unknown as ReturnType<typeof useRouter>);
        vi.mocked(apiFetch).mockResolvedValue({ user: { id: 1, name: 'Lan' } });
    });

    it('posts the trimmed email and the password, then goes to the next page and refreshes', async () => {
        render(<LoginForm next="/quan-an/pho-thin" />);

        await fill('  lan@vidu.com ', 'mat-khau-1');

        expect(apiFetch).toHaveBeenCalledWith('/auth/login', {
            method: 'POST',
            json: { email: 'lan@vidu.com', password: 'mat-khau-1' },
        });
        expect(router.replace).toHaveBeenCalledWith('/quan-an/pho-thin');
        expect(router.refresh).toHaveBeenCalled();
    });

    it('never redirects outside the site even if next is unsafe', async () => {
        render(<LoginForm next="//evil.example" />);

        await fill('lan@vidu.com', 'mat-khau-1');

        expect(router.replace).toHaveBeenCalledWith('/');
    });

    it('shows Vietnamese errors for empty fields, focuses the first and does not call the API', async () => {
        render(<LoginForm next="/" />);

        await fill('', '');

        const email = screen.getByLabelText('Email');
        expect(email).toHaveAttribute('aria-invalid', 'true');
        expect(email).toHaveAccessibleDescription('Vui lòng nhập email.');
        expect(email).toHaveFocus();
        expect(screen.getByLabelText('Mật khẩu')).toHaveAccessibleDescription('Vui lòng nhập mật khẩu.');
        expect(apiFetch).not.toHaveBeenCalled();
    });

    it('rejects a malformed email before calling the API', async () => {
        render(<LoginForm next="/" />);

        await fill('lan@vidu', 'mat-khau-1');

        expect(screen.getByLabelText('Email')).toHaveAccessibleDescription(
            'Email chưa đúng định dạng, ví dụ ban@vidu.com.',
        );
        expect(apiFetch).not.toHaveBeenCalled();
    });

    it.each([
        [401, 'Email hoặc mật khẩu không đúng'],
        [429, 'Bạn đã đăng nhập quá nhiều lần. Vui lòng thử lại sau.'],
    ])('shows the API message for %i and stays on the page', async (status, message) => {
        vi.mocked(apiFetch).mockRejectedValue(new ApiError(status, message));
        render(<LoginForm next="/" />);

        await fill('lan@vidu.com', 'sai-mat-khau');

        expect(await screen.findByRole('alert')).toHaveTextContent(message);
        expect(router.replace).not.toHaveBeenCalled();
        expect(screen.getByRole('button', { name: 'Đăng nhập' })).toBeEnabled();
    });

    it('shows a connection message when the request fails without a response', async () => {
        vi.mocked(apiFetch).mockRejectedValue(new TypeError('Failed to fetch'));
        render(<LoginForm next="/" />);

        await fill('lan@vidu.com', 'mat-khau-1');

        expect(await screen.findByRole('alert')).toHaveTextContent(NETWORK_ERROR);
    });

    it('maps API field errors to Vietnamese messages instead of the raw English text', async () => {
        vi.mocked(apiFetch).mockRejectedValue(
            new ApiError(400, 'Dữ liệu không hợp lệ', { email: ['Invalid email address'] }),
        );
        render(<LoginForm next="/" />);

        await fill('lan@vidu.com', 'mat-khau-1');

        const email = screen.getByLabelText('Email');
        expect(email).toHaveAccessibleDescription('Email chưa hợp lệ (tối đa 200 ký tự).');
        expect(screen.queryByText('Invalid email address')).not.toBeInTheDocument();
    });

    it('toggles the password visibility', async () => {
        const user = userEvent.setup();
        render(<LoginForm next="/" />);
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
