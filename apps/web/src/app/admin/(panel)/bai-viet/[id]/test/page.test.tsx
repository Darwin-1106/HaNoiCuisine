// Edit-article tests: id validation, sign-in redirect, prefilled form, changed-field PATCH and publication controls
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AdminArticleDetail } from '@/lib/api/admin-types';
import * as admin from '@/lib/api/admin';
import AdminEditArticlePage, { dynamic, metadata } from '../page';

vi.mock('@/lib/api/admin', async () => {
    const actual = await vi.importActual<typeof import('@/lib/api/admin')>('@/lib/api/admin');
    return {
        adminSignInPath: actual.adminSignInPath,
        orSignIn: actual.orSignIn,
        parseAdminId: actual.parseAdminId,
        getAdminArticle: vi.fn(),
    };
});

const push = vi.fn();
const refresh = vi.fn();

vi.mock('next/navigation', () => ({
    redirect: (url: string) => {
        throw new Error(`NEXT_REDIRECT ${url}`);
    },
    notFound: () => {
        throw new Error('NEXT_NOT_FOUND');
    },
    useRouter: () => ({ push, refresh }),
}));

const fetchMock = vi.fn();

const article: AdminArticleDetail = {
    id: 3,
    title: 'Ăn sáng ở Hà Nội: nên thử gì?',
    slug: 'an-sang-o-ha-noi',
    summary: 'Những món sáng quen thuộc.',
    contentMd: '## Phở\n\nĂn sớm.',
    coverImage: null,
    authorId: 1,
    publishedAt: null,
    createdAt: '2026-09-30T08:00:00.000Z',
};

function renderPage(id = '3', searchParams: Record<string, string> = {}) {
    return AdminEditArticlePage({ params: Promise.resolve({ id }), searchParams: Promise.resolve(searchParams) });
}

function jsonResponse(status: number, body: unknown) {
    return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
}

function field(name: RegExp) {
    return screen.getByRole('textbox', { name });
}

beforeEach(() => {
    vi.stubGlobal('fetch', fetchMock);
    vi.mocked(admin.getAdminArticle).mockResolvedValue(article);
});

describe('AdminEditArticlePage', () => {
    it('is dynamic and not indexed', () => {
        expect(dynamic).toBe('force-dynamic');
        expect(metadata.title).toBe('Sửa bài viết – Quản trị');
        expect(metadata.robots).toEqual({ index: false, follow: false });
    });

    it('returns not found for invalid ids without calling the API', async () => {
        for (const bad of ['abc', '0', '07', '-1', '2147483648']) {
            await expect(renderPage(bad)).rejects.toThrow('NEXT_NOT_FOUND');
        }
        expect(admin.getAdminArticle).not.toHaveBeenCalled();
    });

    it('redirects to sign-in with this page as next when the session expired', async () => {
        vi.mocked(admin.getAdminArticle).mockResolvedValue(null);

        await expect(renderPage('3')).rejects.toThrow('NEXT_REDIRECT /admin/dang-nhap?next=%2Fadmin%2Fbai-viet%2F3');
        expect(admin.getAdminArticle).toHaveBeenCalledWith(3);
    });

    it('prefills the form, shows facts and the created notice only after creation', async () => {
        const { unmount } = render(await renderPage('3', { 'da-tao': '1' }));

        expect(screen.getByRole('heading', { level: 1, name: `Sửa bài: ${article.title}` })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Xoá bài viết' })).toBeInTheDocument();
        expect(field(/^Tiêu đề/)).toHaveValue(article.title);
        expect(field(/^Slug/)).toHaveValue(article.slug);
        expect(field(/^Tóm tắt/)).toHaveValue(article.summary);
        expect(field(/^Ảnh bìa/)).toHaveValue('');
        expect(field(/^Nội dung Markdown/)).toHaveValue(article.contentMd);
        expect(
            within(screen.getByRole('region', { name: 'Xem trước' })).getByRole('heading', { name: 'Phở' }),
        ).toBeInTheDocument();
        expect(screen.getByText('#3')).toBeInTheDocument();
        expect(screen.getByText('30/09/2026')).toBeInTheDocument();
        expect(screen.getByText(/Đã tạo bản nháp/)).toBeInTheDocument();
        unmount();

        render(await renderPage('3'));
        expect(screen.queryByText(/Đã tạo bản nháp/)).toBeNull();
    });

    it('does not send anything when nothing changed', async () => {
        const user = userEvent.setup();
        render(await renderPage());

        await user.click(screen.getByRole('button', { name: 'Lưu thay đổi' }));

        expect(screen.getByRole('status')).toHaveTextContent('Chưa có thay đổi nào để lưu.');
        expect(fetchMock).not.toHaveBeenCalled();
    });

    it('PATCHes only the changed fields and shows a success notice', async () => {
        const user = userEvent.setup();
        fetchMock.mockResolvedValue(
            jsonResponse(200, {
                article: { ...article, summary: null, coverImage: 'https://example.com/pho.jpg' },
            }),
        );
        render(await renderPage());

        await user.clear(field(/^Tóm tắt/));
        await user.type(field(/^Ảnh bìa/), 'https://example.com/pho.jpg');
        await user.type(field(/^Tiêu đề/), ' ');
        await user.click(screen.getByRole('button', { name: 'Lưu thay đổi' }));

        await waitFor(() => expect(screen.getByText('Đã lưu thay đổi.')).toBeInTheDocument());
        const [url, init] = fetchMock.mock.calls[0];
        expect(url).toBe('/api/v1/admin/articles/3');
        expect(init.method).toBe('PATCH');
        expect(JSON.parse(init.body)).toEqual({ summary: null, coverImage: 'https://example.com/pho.jpg' });
        expect(field(/^Slug/)).toHaveValue(article.slug);
        expect(refresh).toHaveBeenCalledTimes(1);
    });

    it('keeps the slug when the title changes on an existing article', async () => {
        const user = userEvent.setup();
        render(await renderPage());

        await user.type(field(/^Tiêu đề/), ' mới');

        expect(field(/^Slug/)).toHaveValue(article.slug);
    });

    it('publishes a draft now from the publication card', async () => {
        const user = userEvent.setup();
        fetchMock.mockResolvedValue(new Response(null, { status: 204 }));
        render(await renderPage());

        const card = screen.getByRole('region', { name: 'Xuất bản' });
        expect(card).toHaveTextContent('Bản nháp');
        expect(within(card).queryByRole('button', { name: 'Gỡ xuống' })).toBeNull();
        await user.click(within(card).getByRole('button', { name: 'Xuất bản ngay' }));

        await waitFor(() => expect(within(card).getByText('Đã xuất bản bài viết.')).toBeInTheDocument());
        const [url, init] = fetchMock.mock.calls[0];
        expect(url).toBe('/api/v1/admin/articles/3/publication');
        expect(init.method).toBe('PATCH');
        expect(JSON.parse(init.body)).toEqual({ published: true });
        expect(refresh).toHaveBeenCalledTimes(1);
    });

    it('takes a published article down only after confirmation and links to the public page', async () => {
        const user = userEvent.setup();
        vi.mocked(admin.getAdminArticle).mockResolvedValue({ ...article, publishedAt: '2026-10-01T00:00:00.000Z' });
        fetchMock.mockResolvedValue(new Response(null, { status: 204 }));
        render(await renderPage());

        const card = screen.getByRole('region', { name: 'Xuất bản' });
        expect(card).toHaveTextContent('Đã xuất bản');
        expect(card).toHaveTextContent('Đăng lúc 01/10/2026 lúc 07:00');
        expect(within(card).getByRole('link', { name: 'Xem trên trang' })).toHaveAttribute(
            'href',
            '/cam-nang/an-sang-o-ha-noi',
        );
        expect(within(card).queryByRole('button', { name: 'Xuất bản ngay' })).toBeNull();

        await user.click(within(card).getByRole('button', { name: 'Gỡ xuống' }));
        expect(fetchMock).not.toHaveBeenCalled();
        const dialog = screen.getByRole('alertdialog', { name: 'Gỡ bài viết xuống?' });
        await user.click(within(dialog).getByRole('button', { name: 'Gỡ xuống' }));

        await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument());
        expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({ published: false });
        expect(within(card).getByText('Đã gỡ bài viết xuống.')).toBeInTheDocument();
    });

    it('labels a future date as scheduled and offers publish now or back to draft', async () => {
        vi.mocked(admin.getAdminArticle).mockResolvedValue({ ...article, publishedAt: '2099-01-20T01:00:00.000Z' });
        render(await renderPage());

        const card = screen.getByRole('region', { name: 'Xuất bản' });
        expect(card).toHaveTextContent('Đã lên lịch');
        expect(card).toHaveTextContent('Sẽ hiện từ 20/01/2099 lúc 08:00');
        expect(within(card).getByRole('button', { name: 'Xuất bản ngay' })).toBeInTheDocument();
        expect(within(card).getByRole('button', { name: 'Huỷ lịch, về bản nháp' })).toBeInTheDocument();
    });

    it('shows the API error when publishing fails', async () => {
        const user = userEvent.setup();
        fetchMock.mockResolvedValue(jsonResponse(404, { error: 'Không tìm thấy bài viết' }));
        render(await renderPage());

        const card = screen.getByRole('region', { name: 'Xuất bản' });
        await user.click(within(card).getByRole('button', { name: 'Xuất bản ngay' }));

        expect(await within(card).findByRole('alert')).toHaveTextContent('Không tìm thấy bài viết');
        expect(refresh).not.toHaveBeenCalled();
    });
});
