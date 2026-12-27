// Restaurant detail page tests: facts, signature dishes, rating summary, reviews, metadata, notFound, content language and English UI
import { screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getRestaurant } from '@/lib/api/public';
import type { RestaurantDetail } from '@/lib/api/types';
import { phoThinDetail } from '@/test/fixtures';
import { renderWithIntl } from '@/test/intl';
import RestaurantPage, { generateMetadata } from '../page';
import { loadViewer } from '../viewer';

vi.mock('@/lib/api/public', () => ({ getRestaurant: vi.fn() }));
vi.mock('../viewer', () => ({ loadViewer: vi.fn() }));
vi.mock('../actions', () => ({ revalidateRestaurant: vi.fn() }));
vi.mock('next/navigation', () => ({
    permanentRedirect: vi.fn(),
    redirect: vi.fn(),
    notFound: vi.fn(() => {
        throw new Error('NEXT_NOT_FOUND');
    }),
    useRouter: vi.fn(() => ({ refresh: vi.fn() })),
    usePathname: vi.fn(() => '/quan-an/pho-thin-lo-duc'),
}));

const detail: RestaurantDetail = {
    ...phoThinDetail,
    phone: '024 3821 2709',
    dishes: [
        {
            restaurantId: 1,
            dishId: 7,
            signature: false,
            dish: { id: 7, name: 'Quẩy', slug: 'quay', description: null, originStory: null, image: null },
        },
        ...phoThinDetail.dishes,
    ],
};

async function renderPage(slug = 'pho-thin-lo-duc', locale: 'vi' | 'en' = 'vi') {
    renderWithIntl(await RestaurantPage({ params: Promise.resolve({ locale, slug }) }), { locale });
}

function readJsonLd(): Record<string, unknown> {
    const scripts = document.querySelectorAll('script[type="application/ld+json"]');
    expect(scripts).toHaveLength(1);
    return JSON.parse(scripts[0].textContent ?? '');
}

beforeEach(() => {
    vi.stubEnv('SITE_URL', 'https://hanoicuisine.test');
});

describe('RestaurantPage', () => {
    beforeEach(() => {
        vi.mocked(getRestaurant).mockResolvedValue(detail);
        vi.mocked(loadViewer).mockResolvedValue({ status: 'anonymous' });
    });

    it('renders the name, district and the info card facts', async () => {
        await renderPage();

        expect(getRestaurant).toHaveBeenCalledWith('pho-thin-lo-duc');
        expect(loadViewer).toHaveBeenCalledWith('pho-thin-lo-duc');
        expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
        expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Phở Thìn Lò Đúc');
        expect(screen.getByText('Quán nổi tiếng với món Phở bò.')).toBeInTheDocument();
        expect(screen.getByRole('heading', { level: 1 })).not.toHaveAttribute('lang');
        expect(screen.getByText('Quán nổi tiếng với món Phở bò.')).not.toHaveAttribute('lang');

        const info = within(screen.getByRole('complementary', { name: 'Thông tin quán' }));
        expect(info.getByText('13 Lò Đúc, Hai Bà Trưng')).toBeInTheDocument();
        expect(info.getByText('06:00 - 21:00')).toBeInTheDocument();
        expect(info.getByText('13 Lò Đúc, Hai Bà Trưng')).not.toHaveAttribute('lang');
        expect(info.getByText('06:00 - 21:00')).not.toHaveAttribute('lang');
        expect(info.getByText('50.000đ – 80.000đ / người')).toBeInTheDocument();
        expect(info.getByRole('link', { name: '024 3821 2709' })).toHaveAttribute('href', 'tel:02438212709');
        const directions = info.getByRole('link', { name: /Chỉ đường/ });
        expect(directions).toHaveAttribute(
            'href',
            `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent('Phở Thìn Lò Đúc, 13 Lò Đúc, Hai Bà Trưng, Hà Nội')}`,
        );
        expect(directions).toHaveAttribute('rel', 'noopener noreferrer');
    });

    it('hides optional facts the restaurant does not have but still offers directions by address', async () => {
        vi.mocked(getRestaurant).mockResolvedValue({
            ...detail,
            phone: null,
            openHours: null,
            lat: null,
            priceMin: null,
            priceMax: null,
        });

        await renderPage();

        const info = within(screen.getByRole('complementary', { name: 'Thông tin quán' }));
        expect(info.queryByText('Điện thoại')).not.toBeInTheDocument();
        expect(info.queryByText('Giờ mở cửa')).not.toBeInTheDocument();
        expect(info.queryByText('Mức giá')).not.toBeInTheDocument();
        expect(info.getByRole('link', { name: /Chỉ đường/ })).toBeInTheDocument();
    });

    it('lists signature dishes first, linking to the dish pages', async () => {
        await renderPage();

        const section = within(screen.getByRole('region', { name: 'Món đặc trưng' }));
        const links = section.getAllByRole('link');
        expect(links.map((link) => link.getAttribute('href'))).toEqual(['/mon-an/pho-bo', '/mon-an/quay']);
        expect(links[0]).toHaveTextContent('Phở bòMón ký tên');
        expect(links[1]).not.toHaveTextContent('Món ký tên');
    });

    it('computes the average rating and count from the reviews', async () => {
        await renderPage();

        expect(screen.getByText('2 đánh giá · trung bình 4,5 / 5')).toBeInTheDocument();
        expect(screen.getByText('(2 đánh giá)')).toBeInTheDocument();
        const reviews = within(screen.getByRole('list', { name: 'Danh sách đánh giá' })).getAllByRole('listitem');
        expect(reviews).toHaveLength(2);
        expect(reviews[0]).toHaveTextContent('Lan');
        expect(reviews[0]).toHaveTextContent('Nước dùng đậm đà.');
        expect(reviews[1]).toHaveTextContent('Minh');
    });

    it('shows the no-review state when the restaurant has no reviews', async () => {
        vi.mocked(getRestaurant).mockResolvedValue({ ...detail, reviews: [], dishes: [] });

        await renderPage();

        expect(screen.getAllByText('Chưa có đánh giá')).toHaveLength(2);
        expect(screen.getByText('Chưa có đánh giá nào cho quán này.')).toBeInTheDocument();
        expect(screen.queryByRole('region', { name: 'Món đặc trưng' })).not.toBeInTheDocument();
    });

    it('calls notFound when the API has no such restaurant', async () => {
        vi.mocked(getRestaurant).mockResolvedValue(null);

        await expect(renderPage('khong-co')).rejects.toThrow('NEXT_NOT_FOUND');
    });

    it('calls notFound for malformed slugs without calling the API', async () => {
        await expect(renderPage('Bad_Slug')).rejects.toThrow('NEXT_NOT_FOUND');
        await expect(renderPage('../admin')).rejects.toThrow('NEXT_NOT_FOUND');

        expect(getRestaurant).not.toHaveBeenCalled();
    });

    it('embeds Restaurant JSON-LD with address, geo, price and the review rating', async () => {
        await renderPage();

        expect(readJsonLd()).toMatchObject({
            '@context': 'https://schema.org',
            '@type': 'Restaurant',
            name: 'Phở Thìn Lò Đúc',
            url: 'https://hanoicuisine.test/quan-an/pho-thin-lo-duc',
            address: { '@type': 'PostalAddress', streetAddress: '13 Lò Đúc', addressLocality: 'Hà Nội' },
            geo: { '@type': 'GeoCoordinates', latitude: 21.017, longitude: 105.856 },
            priceRange: '50.000đ – 80.000đ',
            aggregateRating: { '@type': 'AggregateRating', reviewCount: detail.reviews.length },
        });
    });

    it('keeps a restaurant name with </script> inside the JSON-LD and leaves out the rating without reviews', async () => {
        const name = 'Quán </script><script>alert(1)</script>';
        vi.mocked(getRestaurant).mockResolvedValue({ ...detail, name, reviews: [] });
        await renderPage();

        const scripts = document.querySelectorAll('script');
        expect(scripts).toHaveLength(1);
        expect(scripts[0].textContent).not.toContain('<');
        const data = readJsonLd();
        expect(data.name).toBe(name);
        expect(data).not.toHaveProperty('aggregateRating');
    });

    it('builds the metadata from the restaurant', async () => {
        await expect(
            generateMetadata({ params: Promise.resolve({ locale: 'vi', slug: 'pho-thin-lo-duc' }) }),
        ).resolves.toMatchObject({
            title: 'Phở Thìn Lò Đúc',
            description: 'Quán nổi tiếng với món Phở bò. 13 Lò Đúc, Hai Bà Trưng, Hà Nội.',
            alternates: {
                canonical: 'https://hanoicuisine.test/quan-an/pho-thin-lo-duc',
                languages: {
                    vi: 'https://hanoicuisine.test/quan-an/pho-thin-lo-duc',
                    en: 'https://hanoicuisine.test/en/quan-an/pho-thin-lo-duc',
                    'x-default': 'https://hanoicuisine.test/quan-an/pho-thin-lo-duc',
                },
            },
            openGraph: {
                title: 'Phở Thìn Lò Đúc',
                url: 'https://hanoicuisine.test/quan-an/pho-thin-lo-duc',
                locale: 'vi_VN',
                type: 'website',
            },
        });

        vi.mocked(getRestaurant).mockResolvedValue(null);
        await expect(
            generateMetadata({ params: Promise.resolve({ locale: 'vi', slug: 'khong-co' }) }),
        ).resolves.toEqual({
            title: 'Không tìm thấy quán',
            robots: { index: false, follow: true },
        });
    });

    it('shows a sign-in prompt and no form or favorite button to anonymous readers', async () => {
        await renderPage();

        expect(screen.getByRole('link', { name: 'Đăng nhập' })).toHaveAttribute(
            'href',
            '/dang-nhap?next=%2Fquan-an%2Fpho-thin-lo-duc',
        );
        expect(screen.queryByRole('button', { name: 'Viết đánh giá' })).not.toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Lưu quán' })).not.toBeInTheDocument();
    });

    it('gives signed-in readers their review controls and the favorite toggle', async () => {
        vi.mocked(loadViewer).mockResolvedValue({
            status: 'signed-in',
            saved: true,
            review: {
                id: 3,
                rating: 5,
                comment: 'Rất ngon',
                createdAt: '2026-12-01T03:00:00.000Z',
                user: { name: 'Toàn' },
            },
        });

        await renderPage();

        const info = within(screen.getByRole('complementary', { name: 'Thông tin quán' }));
        expect(info.getByRole('button', { name: 'Lưu quán' })).toHaveAttribute('aria-pressed', 'true');
        const reviews = within(screen.getByRole('region', { name: 'Đánh giá' }));
        expect(reviews.getByRole('region', { name: 'Đánh giá của bạn' })).toHaveTextContent('Rất ngon');
        expect(screen.queryByRole('link', { name: 'Đăng nhập' })).not.toBeInTheDocument();
    });
});

describe('RestaurantPage in English', () => {
    beforeEach(() => {
        vi.mocked(getRestaurant).mockResolvedValue(detail);
        vi.mocked(loadViewer).mockResolvedValue({ status: 'anonymous' });
    });

    it('renders the interface in English while keeping the restaurant data in Vietnamese', async () => {
        await renderPage('pho-thin-lo-duc', 'en');

        expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Phở Thìn Lò Đúc');
        expect(screen.getByRole('heading', { level: 1 })).toHaveAttribute('lang', 'vi');
        expect(screen.getByText('Quán nổi tiếng với món Phở bò.')).toHaveAttribute('lang', 'vi');
        expect(screen.getByRole('img', { name: 'Photo of Phở Thìn Lò Đúc' })).toBeInTheDocument();
        const crumbs = within(screen.getByRole('navigation', { name: 'Breadcrumb' }));
        expect(crumbs.getByRole('link', { name: 'Home' })).toHaveAttribute('href', '/en');
        expect(crumbs.getByRole('link', { name: 'Restaurants' })).toHaveAttribute('href', '/en/quan-an');

        const info = within(screen.getByRole('complementary', { name: 'Restaurant details' }));
        expect(info.getByText('Address')).toBeInTheDocument();
        expect(info.getByText('Opening hours')).toBeInTheDocument();
        expect(info.getByText('Phone')).toBeInTheDocument();
        expect(info.getByText('13 Lò Đúc, Hai Bà Trưng')).toHaveAttribute('lang', 'vi');
        expect(info.getByText('06:00 - 21:00')).toHaveAttribute('lang', 'vi');
        expect(info.getByText('Address').closest('[lang]')).toBeNull();
        expect(info.getByText('Opening hours').closest('[lang]')).toBeNull();
        expect(info.getByRole('link', { name: '024 3821 2709' })).toHaveAttribute('href', 'tel:02438212709');
        expect(info.getByRole('link', { name: '024 3821 2709' }).closest('[lang]')).toBeNull();
        expect(info.getByText('50,000 VND – 80,000 VND per person')).toBeInTheDocument();
        expect(info.getByText('50,000 VND – 80,000 VND per person')).not.toHaveAttribute('lang');
        expect(
            info.getByRole('link', { name: /^Directions\s?\(opens Google Maps in a new tab\)$/ }),
        ).toBeInTheDocument();

        const dishes = within(screen.getByRole('region', { name: 'Featured dishes' }));
        expect(dishes.getAllByRole('link').map((link) => link.getAttribute('href'))).toEqual([
            '/en/mon-an/pho-bo',
            '/en/mon-an/quay',
        ]);
        expect(dishes.getByText('Signature dish')).toBeInTheDocument();

        expect(screen.getByRole('region', { name: 'Reviews' })).toBeInTheDocument();
        expect(screen.getByText('2 reviews · average 4.5 / 5')).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Sign in' })).toHaveAttribute(
            'href',
            '/en/dang-nhap?next=%2Fen%2Fquan-an%2Fpho-thin-lo-duc',
        );
    });

    it('shows the English empty review state', async () => {
        vi.mocked(getRestaurant).mockResolvedValue({ ...detail, reviews: [], dishes: [] });

        await renderPage('pho-thin-lo-duc', 'en');

        expect(screen.getAllByText('No reviews yet')).toHaveLength(2);
        expect(screen.getByText('No reviews for this restaurant yet.')).toBeInTheDocument();
    });

    it('embeds the English page URL and price in the JSON-LD', async () => {
        await renderPage('pho-thin-lo-duc', 'en');

        expect(readJsonLd()).toMatchObject({
            url: 'https://hanoicuisine.test/en/quan-an/pho-thin-lo-duc',
            priceRange: '50,000 VND – 80,000 VND',
        });
    });

    it('builds English metadata with the English canonical and hreflang links', async () => {
        vi.mocked(getRestaurant).mockResolvedValue({ ...detail, description: null });

        await expect(
            generateMetadata({ params: Promise.resolve({ locale: 'en', slug: 'pho-thin-lo-duc' }) }),
        ).resolves.toMatchObject({
            title: 'Phở Thìn Lò Đúc',
            description: 'Phở Thìn Lò Đúc: 13 Lò Đúc, Hai Bà Trưng, Hanoi. Opening hours, prices and reviews.',
            alternates: {
                canonical: 'https://hanoicuisine.test/en/quan-an/pho-thin-lo-duc',
                languages: {
                    vi: 'https://hanoicuisine.test/quan-an/pho-thin-lo-duc',
                    en: 'https://hanoicuisine.test/en/quan-an/pho-thin-lo-duc',
                },
            },
            openGraph: { locale: 'en_GB', url: 'https://hanoicuisine.test/en/quan-an/pho-thin-lo-duc' },
        });

        vi.mocked(getRestaurant).mockResolvedValue(null);
        await expect(
            generateMetadata({ params: Promise.resolve({ locale: 'en', slug: 'khong-co' }) }),
        ).resolves.toEqual({ title: 'Restaurant not found', robots: { index: false, follow: true } });
    });
});
