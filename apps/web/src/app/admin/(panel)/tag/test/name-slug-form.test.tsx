// Name + slug form tests: auto slug, client validation, exact POST/PATCH bodies, changed-only edits, API errors
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NameSlugForm, type NameSlugFormProps } from '../name-slug-form';

const refresh = vi.fn();

vi.mock('next/navigation', () => ({
    useRouter: () => ({ push: vi.fn(), refresh }),
}));

const fetchMock = vi.fn();

function jsonResponse(status: number, body: unknown) {
    return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
}

function renderForm(props: Partial<NameSlugFormProps> = {}) {
    return render(
        <NameSlugForm
            endpoint="/admin/tags"
            noun="tag"
            nameMax={100}
            slugMax={120}
            namePlaceholder="Có điều hoà"
            slugPlaceholder="co-dieu-hoa"
            cancelHref="/admin/tag"
            {...props}
        />,
    );
}

function lastRequest() {
    const [url, init] = fetchMock.mock.calls[fetchMock.mock.calls.length - 1];
    return { url, method: init.method, body: JSON.parse(init.body), headers: new Headers(init.headers) };
}

beforeEach(() => {
    vi.stubGlobal('fetch', fetchMock);
});

describe('NameSlugForm (create)', () => {
    it('labels both fields as required and builds the slug from the name without diacritics', async () => {
        const user = userEvent.setup();
        renderForm();

        const name = screen.getByRole('textbox', { name: 'Tên tag' });
        expect(name).toBeRequired();
        expect(screen.getByRole('textbox', { name: 'Slug' })).toBeRequired();
        await user.type(name, 'Đặc sản Hà Nội');

        expect(screen.getByRole('textbox', { name: 'Slug' })).toHaveValue('dac-san-ha-noi');
    });

    it('stops following the name once the slug was edited by hand', async () => {
        const user = userEvent.setup();
        renderForm();

        await user.type(screen.getByRole('textbox', { name: 'Tên tag' }), 'Vỉa');
        const slug = screen.getByRole('textbox', { name: 'Slug' });
        await user.clear(slug);
        await user.type(slug, 'le-duong');
        await user.type(screen.getByRole('textbox', { name: 'Tên tag' }), ' hè');

        expect(slug).toHaveValue('le-duong');
    });

    it('shows Vietnamese errors next to the fields and sends nothing when invalid', async () => {
        const user = userEvent.setup();
        renderForm();

        await user.click(screen.getByRole('button', { name: 'Lưu' }));
        expect(screen.getByRole('textbox', { name: 'Tên tag' })).toHaveAccessibleDescription('Nhập tên tag.');
        expect(screen.getByRole('textbox', { name: 'Slug' })).toHaveAttribute('aria-invalid', 'true');

        await user.type(screen.getByRole('textbox', { name: 'Tên tag' }), 'Ăn sáng');
        const slug = screen.getByRole('textbox', { name: 'Slug' });
        await user.clear(slug);
        await user.type(slug, 'An Sang');
        await user.click(screen.getByRole('button', { name: 'Lưu' }));

        expect(screen.getByText('Slug chỉ gồm chữ thường không dấu, số và dấu gạch ngang.')).toBeInTheDocument();
        expect(fetchMock).not.toHaveBeenCalled();
    });

    it('posts exactly the trimmed name and slug, then resets and confirms', async () => {
        const user = userEvent.setup();
        fetchMock.mockResolvedValue(jsonResponse(201, { tag: { id: 12, name: 'Ăn sáng', slug: 'an-sang' } }));
        renderForm();

        await user.type(screen.getByRole('textbox', { name: 'Tên tag' }), '  Ăn sáng  ');
        await user.click(screen.getByRole('button', { name: 'Lưu' }));

        expect(await screen.findByRole('status')).toHaveTextContent('Đã thêm tag “Ăn sáng”.');
        const request = lastRequest();
        expect(request.url).toBe('/api/v1/admin/tags');
        expect(request.method).toBe('POST');
        expect(request.body).toEqual({ name: 'Ăn sáng', slug: 'an-sang' });
        expect(request.headers.get('X-CSRF-Protection')).toBe('1');
        expect(screen.getByRole('textbox', { name: 'Tên tag' })).toHaveValue('');
        expect(screen.getByRole('textbox', { name: 'Slug' })).toHaveValue('');
        expect(refresh).toHaveBeenCalledTimes(1);
    });

    it('disables the submit button while sending', async () => {
        const user = userEvent.setup();
        let resolve: (value: Response) => void = () => {};
        fetchMock.mockReturnValue(new Promise<Response>((done) => (resolve = done)));
        renderForm();

        await user.type(screen.getByRole('textbox', { name: 'Tên tag' }), 'Ăn sáng');
        await user.click(screen.getByRole('button', { name: 'Lưu' }));

        expect(screen.getByRole('button', { name: 'Đang lưu...' })).toBeDisabled();
        resolve(jsonResponse(201, { tag: { id: 1, name: 'Ăn sáng', slug: 'an-sang' } }));
        await waitFor(() => expect(screen.getByRole('button', { name: 'Lưu' })).toBeEnabled());
    });

    it('shows a taken slug next to the slug field and the API message on 409', async () => {
        const user = userEvent.setup();
        fetchMock.mockResolvedValue(jsonResponse(409, { error: 'Slug đã được sử dụng' }));
        renderForm();

        await user.type(screen.getByRole('textbox', { name: 'Tên tag' }), 'Ăn sáng');
        await user.click(screen.getByRole('button', { name: 'Lưu' }));

        expect(await screen.findByRole('alert')).toHaveTextContent('Slug đã được sử dụng');
        expect(screen.getByRole('textbox', { name: 'Slug' })).toHaveAccessibleDescription(
            expect.stringContaining('Slug đã được sử dụng.'),
        );
        expect(screen.getByRole('textbox', { name: 'Tên tag' })).toHaveValue('Ăn sáng');
        expect(refresh).not.toHaveBeenCalled();
    });

    it('maps English field errors from a 400 to Vietnamese messages', async () => {
        const user = userEvent.setup();
        fetchMock.mockResolvedValue(
            jsonResponse(400, {
                error: 'Dữ liệu không hợp lệ',
                details: {
                    formErrors: [],
                    fieldErrors: { name: ['Too big: expected string to have <=100 characters'] },
                },
            }),
        );
        renderForm();

        await user.type(screen.getByRole('textbox', { name: 'Tên tag' }), 'Ăn sáng');
        await user.click(screen.getByRole('button', { name: 'Lưu' }));

        expect(await screen.findByRole('alert')).toHaveTextContent('Dữ liệu không hợp lệ');
        expect(screen.getByRole('textbox', { name: 'Tên tag' })).toHaveAccessibleDescription(
            'Tên tag cần từ 1 đến 100 ký tự.',
        );
    });
});

describe('NameSlugForm (edit)', () => {
    const editing = { id: 4, name: 'Đông', slug: 'dong' };

    it('patches only the changed field to the item path', async () => {
        const user = userEvent.setup();
        fetchMock.mockResolvedValue(jsonResponse(200, { season: { id: 4, name: 'Mùa đông', slug: 'dong' } }));
        renderForm({ endpoint: '/admin/seasons', noun: 'mùa', nameMax: 50, slugMax: 50, editing });

        expect(screen.getByRole('heading', { name: 'Sửa mùa' })).toBeInTheDocument();
        const name = screen.getByRole('textbox', { name: 'Tên mùa' });
        await user.clear(name);
        await user.type(name, 'Mùa đông');

        expect(screen.getByRole('textbox', { name: 'Slug' })).toHaveValue('dong');
        await user.click(screen.getByRole('button', { name: 'Lưu thay đổi' }));

        expect(await screen.findByRole('status')).toHaveTextContent('Đã lưu mùa “Mùa đông”.');
        const request = lastRequest();
        expect(request.url).toBe('/api/v1/admin/seasons/4');
        expect(request.method).toBe('PATCH');
        expect(request.body).toEqual({ name: 'Mùa đông' });
        expect(refresh).toHaveBeenCalledTimes(1);
    });

    it('stays in edit mode with its notice when the renamed item leaves the current list page', async () => {
        const user = userEvent.setup();
        fetchMock.mockResolvedValue(jsonResponse(200, { tag: { id: 4, name: 'Zzz', slug: 'zzz' } }));
        const { rerender } = renderForm({ editing });
        const name = screen.getByRole('textbox', { name: 'Tên tag' });
        await user.clear(name);
        await user.type(name, 'Zzz');
        await user.click(screen.getByRole('button', { name: 'Lưu thay đổi' }));
        expect(await screen.findByRole('status')).toHaveTextContent('Đã lưu tag “Zzz”.');

        rerender(
            <NameSlugForm
                endpoint="/admin/tags"
                noun="tag"
                nameMax={100}
                slugMax={120}
                namePlaceholder="Có điều hoà"
                slugPlaceholder="co-dieu-hoa"
                cancelHref="/admin/tag"
                editing={null}
            />,
        );

        expect(screen.getByRole('heading', { name: 'Sửa tag' })).toBeInTheDocument();
        expect(screen.getByRole('status')).toHaveTextContent('Đã lưu tag “Zzz”.');
        await user.click(screen.getByRole('button', { name: 'Lưu thay đổi' }));
        expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    it('sends nothing when nothing changed', async () => {
        const user = userEvent.setup();
        renderForm({ editing });

        await user.click(screen.getByRole('button', { name: 'Lưu thay đổi' }));

        expect(screen.getByRole('status')).toHaveTextContent('Chưa có thay đổi nào để lưu.');
        expect(fetchMock).not.toHaveBeenCalled();
    });

    it('shows the API message when the item no longer exists', async () => {
        const user = userEvent.setup();
        fetchMock.mockResolvedValue(jsonResponse(404, { error: 'Không tìm thấy thẻ' }));
        renderForm({ editing });

        const slug = screen.getByRole('textbox', { name: 'Slug' });
        await user.clear(slug);
        await user.type(slug, 'mua-dong');
        await user.click(screen.getByRole('button', { name: 'Lưu thay đổi' }));

        expect(await screen.findByRole('alert')).toHaveTextContent('Không tìm thấy thẻ');
        expect(lastRequest().body).toEqual({ slug: 'mua-dong' });
    });
});
