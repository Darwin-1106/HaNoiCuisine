// Create-article tests: client validation, auto slug, exact POST body, API errors per field and the safe live preview
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AdminArticleDetail } from '@/lib/api/admin-types';
import AdminNewArticlePage, { dynamic, metadata } from '../page';

const push = vi.fn();
const refresh = vi.fn();

vi.mock('next/navigation', () => ({
    useRouter: () => ({ push, refresh }),
}));

const fetchMock = vi.fn();

const created: AdminArticleDetail = {
    id: 12,
    title: 'Bún đậu mắm tôm',
    slug: 'bun-dau-mam-tom',
    summary: null,
    contentMd: '## Mở đầu',
    coverImage: null,
    authorId: 1,
    publishedAt: null,
    createdAt: '2026-12-07T03:00:00.000Z',
};

function jsonResponse(status: number, body: unknown) {
    return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
}

function field(name: RegExp) {
    return screen.getByRole('textbox', { name });
}

beforeEach(() => {
    vi.stubGlobal('fetch', fetchMock);
});

describe('AdminNewArticlePage', () => {
    it('is dynamic, not indexed and shows the empty form', () => {
        expect(dynamic).toBe('force-dynamic');
        expect(metadata.title).toBe('Viết bài mới – Quản trị');
        expect(metadata.robots).toEqual({ index: false, follow: false });

        render(<AdminNewArticlePage />);
        expect(screen.getByRole('heading', { level: 1, name: 'Viết bài mới' })).toBeInTheDocument();
        expect(field(/^Tiêu đề/)).toBeRequired();
        expect(field(/^Nội dung Markdown/)).toBeRequired();
        expect(field(/^Tóm tắt/)).not.toBeRequired();
        expect(screen.getByRole('link', { name: 'Huỷ' })).toHaveAttribute('href', '/admin/bai-viet');
    });

    it('blocks an empty submit with Vietnamese messages and focuses the first invalid field', async () => {
        const user = userEvent.setup();
        render(<AdminNewArticlePage />);

        await user.click(screen.getByRole('button', { name: 'Tạo bản nháp' }));

        expect(fetchMock).not.toHaveBeenCalled();
        expect(field(/^Tiêu đề/)).toHaveAccessibleDescription('Nhập tiêu đề bài viết.');
        expect(field(/^Tiêu đề/)).toHaveFocus();
        expect(screen.getByText('Nhập slug cho đường dẫn.')).toBeInTheDocument();
        expect(screen.getByText('Nhập nội dung bài viết.')).toBeInTheDocument();
    });

    it('builds the slug from a Vietnamese title until the slug is edited by hand', async () => {
        const user = userEvent.setup();
        render(<AdminNewArticlePage />);

        await user.type(field(/^Tiêu đề/), 'Đi ăn phố cổ: 5 điều nên biết');
        expect(field(/^Slug/)).toHaveValue('di-an-pho-co-5-dieu-nen-biet');

        await user.clear(field(/^Slug/));
        await user.type(field(/^Slug/), 'pho-co');
        await user.type(field(/^Tiêu đề/), '!');
        expect(field(/^Slug/)).toHaveValue('pho-co');
    });

    it('rejects a bad slug, a non-https cover and an oversized body before sending', async () => {
        const user = userEvent.setup();
        render(<AdminNewArticlePage />);

        await user.type(field(/^Tiêu đề/), 'Bài thử');
        await user.clear(field(/^Slug/));
        await user.type(field(/^Slug/), 'Bai Thu');
        await user.type(field(/^Ảnh bìa/), 'http://example.com/a.jpg');
        fireEvent.change(field(/^Nội dung Markdown/), { target: { value: 'ệ'.repeat(50_000) } });
        await user.click(screen.getByRole('button', { name: 'Tạo bản nháp' }));

        expect(screen.getByText(/Slug chỉ gồm chữ thường không dấu/)).toBeInTheDocument();
        expect(screen.getByText(/Ảnh bìa phải là đường dẫn https/)).toBeInTheDocument();
        expect(fetchMock).not.toHaveBeenCalled();

        await user.clear(field(/^Slug/));
        await user.type(field(/^Slug/), 'bai-thu');
        await user.clear(field(/^Ảnh bìa/));
        await user.click(screen.getByRole('button', { name: 'Tạo bản nháp' }));

        expect(screen.getByRole('alert')).toHaveTextContent('Bài viết quá dài để gửi một lần');
        expect(fetchMock).not.toHaveBeenCalled();
    });

    it('sends only the accepted fields, trimmed, with empty optionals as null, then opens the editor', async () => {
        const user = userEvent.setup();
        let resolve: (value: Response) => void = () => {};
        fetchMock.mockReturnValue(new Promise<Response>((r) => (resolve = r)));
        render(<AdminNewArticlePage />);

        await user.type(field(/^Tiêu đề/), '  Bún đậu mắm tôm  ');
        await user.type(field(/^Tóm tắt/), '   ');
        await user.type(field(/^Nội dung Markdown/), '## Mở đầu');
        await user.click(screen.getByRole('button', { name: 'Tạo bản nháp' }));

        expect(screen.getByRole('button', { name: 'Đang tạo...' })).toBeDisabled();
        const [url, init] = fetchMock.mock.calls[0];
        expect(url).toBe('/api/v1/admin/articles');
        expect(init.method).toBe('POST');
        expect(JSON.parse(init.body)).toEqual({
            title: 'Bún đậu mắm tôm',
            slug: 'bun-dau-mam-tom',
            summary: null,
            coverImage: null,
            contentMd: '## Mở đầu',
        });

        resolve(jsonResponse(201, { article: created }));
        await waitFor(() => expect(push).toHaveBeenCalledWith('/admin/bai-viet/12?da-tao=1'));
        expect(refresh).not.toHaveBeenCalled();
    });

    it('shows a taken slug next to the slug field', async () => {
        const user = userEvent.setup();
        fetchMock.mockResolvedValue(jsonResponse(409, { error: 'Slug đã được sử dụng' }));
        render(<AdminNewArticlePage />);

        await user.type(field(/^Tiêu đề/), 'Ăn sáng ở Hà Nội');
        await user.type(field(/^Nội dung Markdown/), 'Nội dung');
        await user.click(screen.getByRole('button', { name: 'Tạo bản nháp' }));

        await waitFor(() => expect(field(/^Slug/)).toHaveAccessibleDescription(/Slug đã được sử dụng/));
        expect(push).not.toHaveBeenCalled();
    });

    it('maps API field errors to Vietnamese messages and shows the API error', async () => {
        const user = userEvent.setup();
        fetchMock.mockResolvedValue(
            jsonResponse(400, {
                error: 'Dữ liệu không hợp lệ',
                details: { formErrors: [], fieldErrors: { coverImage: ['Invalid URL'] } },
            }),
        );
        render(<AdminNewArticlePage />);

        await user.type(field(/^Tiêu đề/), 'Bài thử');
        await user.type(field(/^Ảnh bìa/), 'https://example.com/a.jpg');
        await user.type(field(/^Nội dung Markdown/), 'Nội dung');
        await user.click(screen.getByRole('button', { name: 'Tạo bản nháp' }));

        expect(await screen.findByRole('alert')).toHaveTextContent('Dữ liệu không hợp lệ');
        expect(field(/^Ảnh bìa/)).toHaveAccessibleDescription(/Ảnh bìa phải là đường dẫn https/);
    });

    it('renders a live Markdown preview without raw HTML, images or unsafe links', async () => {
        render(<AdminNewArticlePage />);
        const preview = screen.getByRole('region', { name: 'Xem trước' });
        expect(preview).toHaveTextContent('Nội dung xem trước sẽ hiện ở đây.');

        fireEvent.change(field(/^Nội dung Markdown/), {
            target: {
                value: [
                    '# Phở bò',
                    '',
                    '**Nước dùng** trong.',
                    '',
                    '<script>alert(1)</script><b>thô</b>',
                    '',
                    '![ảnh](https://example.com/a.jpg)',
                    '',
                    '[an toàn](https://example.com) và [xấu](javascript:alert(1))',
                ].join('\n'),
            },
        });

        await waitFor(() => expect(within(preview).getByRole('heading', { name: 'Phở bò' })).toBeInTheDocument());
        expect(within(preview).getByRole('heading', { name: 'Phở bò' }).tagName).toBe('H2');
        expect(within(preview).getByText('Nước dùng').tagName).toBe('STRONG');
        expect(preview.querySelector('script, b, img')).toBeNull();
        expect(preview).not.toHaveTextContent('thô');
        const link = within(preview).getByRole('link', { name: /an toàn/ });
        expect(link).toHaveAttribute('href', 'https://example.com/');
        expect(link).toHaveAttribute('rel', 'noopener noreferrer');
        expect(within(preview).queryByRole('link', { name: /xấu/ })).toBeNull();
        expect(within(preview).getByText('xấu')).toBeInTheDocument();
    });
});
