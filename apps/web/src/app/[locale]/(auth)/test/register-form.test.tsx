// Sign-up form tests: limits mirroring the API, the exact API call, 409 and 429 messages and the redirect
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useRouter } from 'next/navigation';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiFetch } from '@/lib/api/client';
import { ApiError } from '@/lib/api/errors';
import { RegisterForm } from '../_components/register-form';

vi.mock('next/navigation', () => ({
    useRouter: vi.fn(),
}));

vi.mock('@/lib/api/client', () => ({
    apiFetch: vi.fn(),
}));

const router = { replace: vi.fn(), refresh: vi.fn() };

async function fill(name: string, email: string, password: string) {
    const user = userEvent.setup();
    for (const [label, value] of [
        ['Tên hiển thị', name],
        ['Email', email],
        ['Mật khẩu', password],
    ]) {
        if (value) {
            await user.click(screen.getByLabelText(label));
            await user.paste(value);
        }
    }
    await user.click(screen.getByRole('button', { name: 'Tạo tài khoản' }));
}

describe('RegisterForm', () => {
    beforeEach(() => {
        vi.mocked(useRouter).mockReturnValue(router as unknown as ReturnType<typeof useRouter>);
        vi.mocked(apiFetch).mockResolvedValue({ user: { id: 2, name: 'Lan' } });
    });

    it('shows the helpers from the design', () => {
        render(<RegisterForm next="/" />);

        expect(screen.getByLabelText('Email')).toHaveAccessibleDescription('Chúng tôi không chia sẻ email của bạn');
        expect(screen.getByLabelText('Mật khẩu')).toHaveAccessibleDescription('Ít nhất 8 ký tự');
    });

    it('posts the trimmed name and email with the untouched password, then redirects and refreshes', async () => {
        render(<RegisterForm next="/yeu-thich" />);

        await fill('  Lan  ', ' lan@vidu.com ', ' 12345678 ');

        expect(apiFetch).toHaveBeenCalledWith('/auth/register', {
            method: 'POST',
            json: { name: 'Lan', email: 'lan@vidu.com', password: ' 12345678 ' },
        });
        expect(router.replace).toHaveBeenCalledWith('/yeu-thich');
        expect(router.refresh).toHaveBeenCalled();
    });

    it('never redirects outside the site even if next is unsafe', async () => {
        render(<RegisterForm next="https://evil.example" />);

        await fill('Lan', 'lan@vidu.com', '12345678');

        expect(router.replace).toHaveBeenCalledWith('/');
    });

    it('accepts the boundary lengths 8 and 128 for the password and 100 for the name', async () => {
        const { unmount } = render(<RegisterForm next="/" />);
        await fill('a'.repeat(100), 'lan@vidu.com', '12345678');
        expect(apiFetch).toHaveBeenCalledTimes(1);
        unmount();

        render(<RegisterForm next="/" />);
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
        render(<RegisterForm next="/" />);

        await fill(name, email, password);

        const field = screen.getByLabelText(label);
        expect(field).toHaveAccessibleDescription(message);
        expect(field).toHaveAttribute('aria-invalid', 'true');
        expect(field).toHaveFocus();
        expect(apiFetch).not.toHaveBeenCalled();
    });

    it('marks the email and shows the API message when it is already registered', async () => {
        vi.mocked(apiFetch).mockRejectedValue(new ApiError(409, 'Email đã được sử dụng'));
        render(<RegisterForm next="/" />);

        await fill('Lan', 'lan@vidu.com', '12345678');

        expect(await screen.findByRole('alert')).toHaveTextContent('Email đã được sử dụng');
        const email = screen.getByLabelText('Email');
        expect(email).toHaveAttribute('aria-invalid', 'true');
        expect(email).toHaveFocus();
        expect(router.replace).not.toHaveBeenCalled();
    });

    it('shows the API message for 429', async () => {
        vi.mocked(apiFetch).mockRejectedValue(new ApiError(429, 'Bạn đã đăng kí quá nhiều lần, vui lòng thử lại sau.'));
        render(<RegisterForm next="/" />);

        await fill('Lan', 'lan@vidu.com', '12345678');

        expect(await screen.findByRole('alert')).toHaveTextContent(
            'Bạn đã đăng kí quá nhiều lần, vui lòng thử lại sau.',
        );
    });

    it('maps API field errors for every field to Vietnamese messages', async () => {
        vi.mocked(apiFetch).mockRejectedValue(
            new ApiError(400, 'Dữ liệu không hợp lệ', {
                name: ['Too big'],
                password: ['Too small: expected string to have >=8 characters'],
            }),
        );
        render(<RegisterForm next="/" />);

        await fill('Lan', 'lan@vidu.com', '12345678');

        expect(screen.getByLabelText('Tên hiển thị')).toHaveAccessibleDescription(
            'Tên hiển thị cần từ 1 đến 100 ký tự.',
        );
        expect(screen.getByLabelText('Mật khẩu')).toHaveAccessibleDescription('Mật khẩu cần từ 8 đến 128 ký tự.');
        expect(screen.queryByText(/Too small/)).not.toBeInTheDocument();
    });
});
