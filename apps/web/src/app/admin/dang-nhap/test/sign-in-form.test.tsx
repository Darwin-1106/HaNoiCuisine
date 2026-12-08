// Admin sign-in form tests: client validation, admin success, non-admin sign-out, API 401/429 and field errors
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NOT_ADMIN_MESSAGE, SignInForm } from '../sign-in-form';

const push = vi.fn();
const refresh = vi.fn();

vi.mock('next/navigation', () => ({
    useRouter: () => ({ push, refresh }),
}));

const fetchMock = vi.fn();

function jsonResponse(body: unknown, status = 200): Response {
    return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
}

function user(role: 'ADMIN' | 'USER') {
    return { user: { id: 1, email: 'a@vidu.test', name: 'Lan', role } };
}

async function fillAndSubmit(email = '  Admin@Vidu.test ', password = 'mat-khau-thu') {
    const actor = userEvent.setup();
    await actor.type(screen.getByLabelText(/Email quản trị/), email);
    await actor.type(screen.getByLabelText(/Mật khẩu/), password);
    await actor.click(screen.getByRole('button', { name: 'Đăng nhập' }));
    return actor;
}

beforeEach(() => {
    vi.stubGlobal('fetch', fetchMock);
});

describe('SignInForm', () => {
    it('renders labelled, required email and password fields with the right autocomplete', () => {
        render(<SignInForm next="/admin" />);

        const email = screen.getByLabelText(/Email quản trị/);
        const password = screen.getByLabelText(/Mật khẩu/);
        expect(email).toHaveAttribute('type', 'email');
        expect(email).toHaveAttribute('autocomplete', 'username');
        expect(email).toBeRequired();
        expect(password).toHaveAttribute('type', 'password');
        expect(password).toHaveAttribute('autocomplete', 'current-password');
        expect(screen.getByRole('heading', { level: 1, name: 'Đăng nhập quản trị' })).toBeInTheDocument();
    });

    it('validates on the client before calling the API', async () => {
        const actor = userEvent.setup();
        render(<SignInForm next="/admin" />);

        await actor.click(screen.getByRole('button', { name: 'Đăng nhập' }));

        expect(screen.getByLabelText(/Email quản trị/)).toHaveAccessibleDescription('Nhập email quản trị.');
        expect(screen.getByLabelText(/Mật khẩu/)).toHaveAccessibleDescription('Nhập mật khẩu.');
        expect(screen.getByLabelText(/Email quản trị/)).toHaveAttribute('aria-invalid', 'true');
        expect(screen.getByLabelText(/Email quản trị/)).toHaveFocus();

        await actor.type(screen.getByLabelText(/Email quản trị/), 'khong-phai-email');
        await actor.click(screen.getByRole('button', { name: 'Đăng nhập' }));
        expect(screen.getByLabelText(/Email quản trị/)).toHaveAccessibleDescription('Email không hợp lệ.');
        expect(screen.getByLabelText(/Email quản trị/)).toHaveFocus();
        expect(fetchMock).not.toHaveBeenCalled();
    });

    it('signs an admin in with the trimmed email and goes to the safe next path', async () => {
        fetchMock.mockResolvedValue(jsonResponse(user('ADMIN')));
        render(<SignInForm next="/admin/danh-gia?page=2" />);

        await fillAndSubmit();

        await waitFor(() => expect(push).toHaveBeenCalledWith('/admin/danh-gia?page=2'));
        expect(refresh).toHaveBeenCalled();
        expect(fetchMock).toHaveBeenCalledTimes(1);
        const [url, init] = fetchMock.mock.calls[0];
        expect(url).toBe('/api/v1/auth/login');
        expect(init.method).toBe('POST');
        expect(JSON.parse(init.body)).toEqual({ email: 'Admin@Vidu.test', password: 'mat-khau-thu' });
        expect(new Headers(init.headers).get('X-CSRF-Protection')).toBe('1');
        expect(screen.getByRole('button', { name: 'Đang đăng nhập...' })).toBeDisabled();
    });

    it('never navigates outside /admin even if next points elsewhere', async () => {
        fetchMock.mockResolvedValue(jsonResponse(user('ADMIN')));
        render(<SignInForm next="//evil.example/admin" />);

        await fillAndSubmit();

        await waitFor(() => expect(push).toHaveBeenCalledWith('/admin'));
    });

    it('signs a non-admin back out and explains there is no admin access', async () => {
        fetchMock.mockResolvedValueOnce(jsonResponse(user('USER')));
        fetchMock.mockResolvedValueOnce(new Response(null, { status: 204 }));
        render(<SignInForm next="/admin" />);

        await fillAndSubmit();

        expect(await screen.findByRole('alert')).toHaveTextContent(NOT_ADMIN_MESSAGE);
        expect(NOT_ADMIN_MESSAGE).toBe('Tài khoản này không có quyền quản trị');
        expect(fetchMock).toHaveBeenCalledTimes(2);
        expect(fetchMock.mock.calls[1][0]).toBe('/api/v1/auth/logout');
        expect(fetchMock.mock.calls[1][1].method).toBe('POST');
        expect(push).not.toHaveBeenCalled();
        expect(screen.getByLabelText(/Mật khẩu/)).toHaveValue('');
        expect(screen.getByRole('button', { name: 'Đăng nhập' })).toBeEnabled();
    });

    it('shows the API message for wrong credentials and clears the password', async () => {
        fetchMock.mockResolvedValue(jsonResponse({ error: 'Email hoặc mật khẩu không đúng' }, 401));
        render(<SignInForm next="/admin" />);

        await fillAndSubmit();

        expect(await screen.findByRole('alert')).toHaveTextContent('Email hoặc mật khẩu không đúng');
        expect(screen.getByLabelText(/Mật khẩu/)).toHaveValue('');
        expect(push).not.toHaveBeenCalled();
    });

    it('shows the rate-limit message from the API', async () => {
        fetchMock.mockResolvedValue(
            jsonResponse({ error: 'Bạn đã đăng nhập quá nhiều lần. Vui lòng thử lại sau.' }, 429),
        );
        render(<SignInForm next="/admin" />);

        await fillAndSubmit();

        expect(await screen.findByRole('alert')).toHaveTextContent(
            'Bạn đã đăng nhập quá nhiều lần. Vui lòng thử lại sau.',
        );
    });

    it('maps API field errors to Vietnamese messages next to the inputs', async () => {
        fetchMock.mockResolvedValue(
            jsonResponse(
                {
                    error: 'Dữ liệu không hợp lệ',
                    details: { formErrors: [], fieldErrors: { email: ['Invalid email address'] } },
                },
                400,
            ),
        );
        render(<SignInForm next="/admin" />);

        await fillAndSubmit('a@b.co');

        expect(await screen.findByRole('alert')).toHaveTextContent('Dữ liệu không hợp lệ');
        expect(screen.getByLabelText(/Email quản trị/)).toHaveAccessibleDescription('Email không hợp lệ.');
        expect(screen.queryByText('Invalid email address')).not.toBeInTheDocument();
    });

    it('shows a connection message when the network fails', async () => {
        fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));
        render(<SignInForm next="/admin" />);

        await fillAndSubmit();

        expect(await screen.findByRole('alert')).toHaveTextContent('Không kết nối được máy chủ. Vui lòng thử lại.');
    });
});
