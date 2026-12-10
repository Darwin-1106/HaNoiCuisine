// Dish detail page tests: content, seasons, tags, restaurants and recipes links, metadata, notFound and English UI
import { screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { notFound } from 'next/navigation';
import { getDish } from '@/lib/api/public';
import { phoBoDetail } from '@/test/fixtures';
import { renderWithIntl } from '@/test/intl';
import DishDetailPage, { generateMetadata } from '../page';

vi.mock('@/lib/api/public', () => ({ getDish: vi.fn() }));
vi.mock('next/navigation', () => ({
    notFound: vi.fn(() => {
        throw new Error('NEXT_NOT_FOUND');
    }),
    redirect: vi.fn(),
    permanentRedirect: vi.fn(),
}));

async function renderPage(slug: string, locale: 'vi' | 'en' = 'vi') {
    renderWithIntl(await DishDetailPage({ params: Promise.resolve({ locale, slug }) }), { locale });
}

beforeEach(() => {
    vi.stubEnv('SITE_URL', 'https://hanoicuisine.test');
});

describe('DishDetailPage', () => {
    beforeEach(() => {
        vi.mocked(getDish).mockResolvedValue(phoBoDetail);
    });

    it('renders the dish with its season, restaurants and recipes', async () => {
        await renderPage('pho-bo');

        expect(getDish).toHaveBeenCalledWith('pho-bo');
        expect(screen.getByRole('heading', { level: 1, name: 'Phở bò' })).toBeInTheDocument();
        expect(screen.getByText('Nước dùng xương bò hầm lâu, bánh phở mềm.')).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Mùa đông · Tháng 10 – 2' })).toHaveAttribute(
            'href',
            '/mon-theo-mua?mua=dong',
        );

        const restaurants = screen.getByRole('region', { name: 'Quán bán món này' });
        const restaurant = within(restaurants).getByRole('link', { name: /Phở Thìn Lò Đúc/ });
        expect(restaurant).toHaveAttribute('href', '/quan-an/pho-thin-lo-duc');
        expect(restaurant).toHaveTextContent('Hai Bà Trưng');
        expect(restaurant).toHaveTextContent('50.000đ – 80.000đ');
        expect(restaurant).toHaveTextContent('Món ký tên');
        expect(within(restaurants).getByRole('link', { name: 'Tìm trong danh sách quán' })).toHaveAttribute(
            'href',
            '/quan-an?dish=pho-bo',
        );

        const recipes = screen.getByRole('region', { name: 'Công thức nấu' });
        const recipe = within(recipes).getByRole('link', { name: /Cách nấu phở bò Hà Nội/ });
        expect(recipe).toHaveAttribute('href', '/cong-thuc/cach-nau-pho-bo');
        expect(recipe).toHaveTextContent('4 giờ');
        expect(recipe).toHaveTextContent('Khó');
        expect(recipe).toHaveTextContent('4 người');

        expect(screen.queryByRole('heading', { name: 'Câu chuyện món ăn' })).not.toBeInTheDocument();
        expect(screen.queryByRole('list', { name: 'Thẻ' })).not.toBeInTheDocument();
        const breadcrumb = screen.getByRole('navigation', { name: 'Đường dẫn' });
        expect(within(breadcrumb).getByRole('link', { name: 'Món ăn' })).toHaveAttribute('href', '/mon-an');
    });

    it('shows the origin story and tags when present', async () => {
        vi.mocked(getDish).mockResolvedValue({
            ...phoBoDetail,
            originStory: 'Phở ra đời đầu thế kỷ 20 ở Nam Định và Hà Nội.',
            tags: [{ tag: { name: 'Món nước', slug: 'mon-nuoc' } }],
        });

        await renderPage('pho-bo');

        expect(screen.getByRole('heading', { level: 2, name: 'Câu chuyện món ăn' })).toBeInTheDocument();
        expect(screen.getByText('Phở ra đời đầu thế kỷ 20 ở Nam Định và Hà Nội.')).toBeInTheDocument();
        expect(within(screen.getByRole('list', { name: 'Thẻ' })).getByText('Món nước')).toBeInTheDocument();
    });

    it('handles a dish without restaurants or recipes', async () => {
        vi.mocked(getDish).mockResolvedValue({ ...phoBoDetail, restaurants: [], recipes: [] });

        await renderPage('pho-bo');

        expect(screen.getByText('Chưa có quán nào bán món này trong danh sách.')).toBeInTheDocument();
        expect(screen.queryByRole('link', { name: 'Tìm trong danh sách quán' })).not.toBeInTheDocument();
        expect(screen.queryByRole('region', { name: 'Công thức nấu' })).not.toBeInTheDocument();
    });

    it('calls notFound when the API has no such dish', async () => {
        vi.mocked(getDish).mockResolvedValue(null);

        await expect(renderPage('khong-co')).rejects.toThrow('NEXT_NOT_FOUND');
        expect(notFound).toHaveBeenCalled();
    });

    it('calls notFound without hitting the API for a malformed slug', async () => {
        await expect(renderPage('../admin')).rejects.toThrow('NEXT_NOT_FOUND');
        expect(getDish).not.toHaveBeenCalled();
    });

    it('builds metadata from the dish and for a missing dish', async () => {
        await expect(
            generateMetadata({ params: Promise.resolve({ locale: 'vi', slug: 'pho-bo' }) }),
        ).resolves.toMatchObject({
            title: 'Phở bò',
            description: 'Nước dùng xương bò hầm lâu, bánh phở mềm.',
            alternates: {
                canonical: 'https://hanoicuisine.test/mon-an/pho-bo',
                languages: {
                    vi: 'https://hanoicuisine.test/mon-an/pho-bo',
                    en: 'https://hanoicuisine.test/en/mon-an/pho-bo',
                    'x-default': 'https://hanoicuisine.test/mon-an/pho-bo',
                },
            },
            openGraph: { locale: 'vi_VN' },
        });

        vi.mocked(getDish).mockResolvedValue(null);
        await expect(
            generateMetadata({ params: Promise.resolve({ locale: 'vi', slug: 'khong-co' }) }),
        ).resolves.toEqual({
            title: 'Không tìm thấy món ăn',
            robots: { index: false, follow: true },
        });
    });
    it('builds English metadata with the English fallback description', async () => {
        vi.mocked(getDish).mockResolvedValue({ ...phoBoDetail, description: null });

        await expect(
            generateMetadata({ params: Promise.resolve({ locale: 'en', slug: 'pho-bo' }) }),
        ).resolves.toMatchObject({
            title: 'Phở bò',
            description: 'Phở bò: where to eat it, its best season and how to cook it.',
            alternates: { canonical: 'https://hanoicuisine.test/en/mon-an/pho-bo' },
            openGraph: { locale: 'en_GB' },
        });

        vi.mocked(getDish).mockResolvedValue(null);
        await expect(
            generateMetadata({ params: Promise.resolve({ locale: 'en', slug: 'khong-co' }) }),
        ).resolves.toEqual({ title: 'Dish not found', robots: { index: false, follow: true } });
    });

    it('uses the Vietnamese fallback description when the dish has none', async () => {
        vi.mocked(getDish).mockResolvedValue({ ...phoBoDetail, description: null });

        await expect(
            generateMetadata({ params: Promise.resolve({ locale: 'vi', slug: 'pho-bo' }) }),
        ).resolves.toMatchObject({ description: 'Phở bò: quán bán, mùa ngon nhất và công thức nấu.' });
    });

    it('renders the English page with English labels, formats and /en links', async () => {
        vi.mocked(getDish).mockResolvedValue({
            ...phoBoDetail,
            originStory: 'Phở ra đời đầu thế kỷ 20 ở Nam Định và Hà Nội.',
            tags: [{ tag: { name: 'Món nước', slug: 'mon-nuoc' } }],
        });

        await renderPage('pho-bo', 'en');

        expect(screen.getByRole('heading', { level: 1, name: 'Phở bò' })).toBeInTheDocument();
        const breadcrumb = screen.getByRole('navigation', { name: 'Breadcrumb' });
        expect(breadcrumb).toHaveTextContent('Home/Dishes/Phở bò');
        expect(within(breadcrumb).getByRole('link', { name: 'Home' })).toHaveAttribute('href', '/en');
        expect(within(breadcrumb).getByRole('link', { name: 'Dishes' })).toHaveAttribute('href', '/en/mon-an');

        const seasons = screen.getByRole('list', { name: 'Best seasons' });
        expect(within(seasons).getByRole('link', { name: 'Winter · October – February' })).toHaveAttribute(
            'href',
            '/en/mon-theo-mua?mua=dong',
        );
        expect(within(screen.getByRole('list', { name: 'Tags' })).getByText('Món nước')).toBeInTheDocument();
        expect(screen.getByRole('heading', { level: 2, name: 'The story behind the dish' })).toBeInTheDocument();

        const restaurants = screen.getByRole('region', { name: 'Restaurants serving this dish' });
        const restaurant = within(restaurants).getByRole('link', { name: /Phở Thìn Lò Đúc/ });
        expect(restaurant).toHaveAttribute('href', '/en/quan-an/pho-thin-lo-duc');
        expect(restaurant).toHaveTextContent('50,000 VND – 80,000 VND');
        expect(restaurant).toHaveTextContent('Signature dish');
        expect(within(restaurants).getByRole('link', { name: 'Find in the restaurant list' })).toHaveAttribute(
            'href',
            '/en/quan-an?dish=pho-bo',
        );

        const recipes = screen.getByRole('region', { name: 'Recipes' });
        const recipe = within(recipes).getByRole('link', { name: /Cách nấu phở bò Hà Nội/ });
        expect(recipe).toHaveAttribute('href', '/en/cong-thuc/cach-nau-pho-bo');
        expect(recipe).toHaveTextContent('4 hr');
        expect(recipe).toHaveTextContent('Hard');
        expect(recipe).toHaveTextContent('Serves 4');
    });

    it('shows the English message for a dish without restaurants', async () => {
        vi.mocked(getDish).mockResolvedValue({ ...phoBoDetail, restaurants: [], recipes: [] });

        await renderPage('pho-bo', 'en');

        expect(screen.getByText('No restaurants in the list serve this dish yet.')).toBeInTheDocument();
        expect(screen.queryByRole('region', { name: 'Recipes' })).not.toBeInTheDocument();
    });
});
