// Restaurant list page tests: API arguments from the URL, filter form, cards, empty state, pagination and English UI
import { screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getDish, listDishes, listDistricts, listRestaurants } from '@/lib/api/public';
import type { RestaurantListItem } from '@/lib/api/types';
import { bunCha, page, phoBo, phoBoDetail, phoThin } from '@/test/fixtures';
import { renderWithIntl } from '@/test/intl';
import RestaurantsPage from '../page';

vi.mock('@/lib/api/public', () => ({
    listRestaurants: vi.fn(),
    listDistricts: vi.fn(),
    listDishes: vi.fn(),
    getDish: vi.fn(),
}));

const districts = [
    { id: 1, name: 'Hoàn Kiếm', slug: 'hoan-kiem' },
    { id: 2, name: 'Hai Bà Trưng', slug: 'hai-ba-trung' },
];

const chaCa: RestaurantListItem = {
    ...phoThin,
    id: 5,
    name: 'Chả cá Thăng Long',
    slug: 'cha-ca-thang-long',
    priceMin: null,
    priceMax: null,
    district: { id: 1, name: 'Hoàn Kiếm', slug: 'hoan-kiem' },
    dishes: [],
};

async function renderPage(searchParams: Record<string, string | string[]> = {}, locale: 'vi' | 'en' = 'vi') {
    const page = await RestaurantsPage({
        params: Promise.resolve({ locale }),
        searchParams: Promise.resolve(searchParams),
    });
    renderWithIntl(page, { locale });
}

describe('RestaurantsPage', () => {
    beforeEach(() => {
        vi.mocked(listRestaurants).mockResolvedValue(page([phoThin, chaCa]));
        vi.mocked(listDistricts).mockResolvedValue(districts);
        vi.mocked(listDishes).mockResolvedValue(page([phoBo, bunCha], { limit: 50 }));
    });

    it('requests the first page without filters and loads the lookups', async () => {
        await renderPage();

        expect(listRestaurants).toHaveBeenCalledWith({
            q: undefined,
            district: undefined,
            dish: undefined,
            maxPrice: undefined,
            page: 1,
            limit: 12,
        });
        expect(listDistricts).toHaveBeenCalledTimes(1);
        expect(listDishes).toHaveBeenCalledWith({ limit: 50 });
        expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
        expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Quán ăn ngon Hà Nội');
        expect(screen.getByText('2 quán')).toBeInTheDocument();
        expect(screen.queryByText('phù hợp bộ lọc')).not.toBeInTheDocument();
        expect(screen.queryByRole('list', { name: 'Bộ lọc đang dùng' })).not.toBeInTheDocument();
    });

    it('renders restaurant cards with district, signature dish and price', async () => {
        await renderPage();

        const cards = screen.getAllByRole('article');
        expect(cards).toHaveLength(2);
        const first = within(cards[0]);
        expect(first.getByRole('link', { name: 'Phở Thìn Lò Đúc' })).toHaveAttribute(
            'href',
            '/quan-an/pho-thin-lo-duc',
        );
        expect(first.getByText('Hai Bà Trưng')).toBeInTheDocument();
        expect(first.getByText('Phở bò')).toBeInTheDocument();
        expect(cards[0].querySelector('[lang]')).toBeNull();
        expect(first.getByText('50.000đ – 80.000đ')).toBeInTheDocument();
        expect(first.getByRole('img', { name: 'Ảnh quán Phở Thìn Lò Đúc' })).toBeInTheDocument();
        expect(within(cards[1]).getByText('Chưa có giá')).toBeInTheDocument();
    });

    it('passes valid filters to the API and keeps them in the form and links', async () => {
        vi.mocked(listRestaurants).mockResolvedValue(page([phoThin], { total: 30, page: 2 }));

        await renderPage({ q: '  phở ', district: 'hai-ba-trung', dish: 'pho-bo', maxPrice: '100000', page: '2' });

        expect(listRestaurants).toHaveBeenCalledWith({
            q: 'phở',
            district: 'hai-ba-trung',
            dish: 'pho-bo',
            maxPrice: 100000,
            page: 2,
            limit: 12,
        });
        expect(screen.getByRole('searchbox', { name: 'Tìm quán' })).toHaveValue('phở');
        expect(screen.getByRole('combobox', { name: 'Quận' })).toHaveValue('hai-ba-trung');
        expect(screen.getByRole('combobox', { name: 'Món' })).toHaveValue('pho-bo');
        expect(screen.getByRole('combobox', { name: 'Mức giá' })).toHaveValue('100000');
        expect(screen.getByText('phù hợp bộ lọc')).toBeInTheDocument();

        const active = within(screen.getByRole('list', { name: 'Bộ lọc đang dùng' }));
        expect(active.getByRole('link', { name: 'Bỏ lọc Hai Bà Trưng' })).toHaveAttribute(
            'href',
            '/quan-an?q=ph%E1%BB%9F&dish=pho-bo&maxPrice=100000',
        );
        expect(active.getByRole('link', { name: 'Bỏ lọc Đến 100.000đ' })).toHaveAttribute(
            'href',
            '/quan-an?q=ph%E1%BB%9F&district=hai-ba-trung&dish=pho-bo',
        );
        expect(active.getByRole('link', { name: 'Xoá bộ lọc' })).toHaveAttribute('href', '/quan-an');

        const pagination = within(screen.getByRole('navigation', { name: 'Phân trang' }));
        expect(pagination.getByRole('link', { name: '3' })).toHaveAttribute(
            'href',
            '/quan-an?q=ph%E1%BB%9F&district=hai-ba-trung&dish=pho-bo&maxPrice=100000&page=3',
        );
        expect(pagination.getByRole('link', { name: '2' })).toHaveAttribute('aria-current', 'page');
    });

    it('ignores malformed slugs, unknown prices and bad page numbers', async () => {
        await renderPage({ q: ['bún', 'chả'], district: 'Hai Ba', dish: '../admin', maxPrice: '75000', page: '-1' });

        expect(listRestaurants).toHaveBeenCalledWith({
            q: 'bún',
            district: undefined,
            dish: undefined,
            maxPrice: undefined,
            page: 1,
            limit: 12,
        });
        expect(screen.getByRole('combobox', { name: 'Quận' })).toHaveValue('');
        expect(screen.getByRole('combobox', { name: 'Mức giá' })).toHaveValue('');
    });

    it('keeps a selected dish that is not among the first 50 options', async () => {
        vi.mocked(getDish).mockResolvedValue({ ...phoBoDetail, name: 'Bánh tôm', slug: 'banh-tom' });

        await renderPage({ dish: 'banh-tom' });

        expect(getDish).toHaveBeenCalledWith('banh-tom');
        const dish = within(screen.getByRole('combobox', { name: 'Món' }));
        expect(dish.getByRole('option', { name: 'Bánh tôm' })).toHaveValue('banh-tom');
        expect(screen.getByRole('combobox', { name: 'Món' })).toHaveValue('banh-tom');
    });

    it('does not look up a dish that is already among the options', async () => {
        await renderPage({ dish: 'bun-cha' });

        expect(getDish).not.toHaveBeenCalled();
    });

    it('builds a GET search form with the district, dish and price options', async () => {
        await renderPage();

        const form = screen.getByRole('search', { name: 'Tìm và lọc quán ăn' });
        expect(form).toHaveAttribute('method', 'get');
        expect(form).toHaveAttribute('action', '/quan-an');
        const district = within(screen.getByRole('combobox', { name: 'Quận' }));
        expect(district.getAllByRole('option').map((option) => option.textContent)).toEqual([
            'Tất cả quận',
            'Hoàn Kiếm',
            'Hai Bà Trưng',
        ]);
        const dish = within(screen.getByRole('combobox', { name: 'Món' }));
        expect(dish.getByRole('option', { name: 'Bún chả' })).toHaveValue('bun-cha');
        const price = within(screen.getByRole('combobox', { name: 'Mức giá' }));
        expect(price.getAllByRole('option').map((option) => option.getAttribute('value'))).toEqual([
            '',
            '50000',
            '100000',
            '200000',
        ]);
        expect(screen.getByRole('button', { name: 'Tìm kiếm' })).toHaveAttribute('type', 'submit');
        expect(screen.getByRole('button', { name: 'Lọc' })).toHaveAttribute('type', 'submit');
    });

    it('shows an empty state with a clear-filters link when nothing matches', async () => {
        vi.mocked(listRestaurants).mockResolvedValue(page<RestaurantListItem>([]));

        await renderPage({ district: 'hoan-kiem' });

        expect(screen.getByText('Không tìm thấy quán phù hợp')).toBeInTheDocument();
        const links = screen.getAllByRole('link', { name: 'Xoá bộ lọc' });
        expect(links.length).toBeGreaterThan(0);
        links.forEach((link) => expect(link).toHaveAttribute('href', '/quan-an'));
        expect(screen.queryByRole('article')).not.toBeInTheDocument();
        expect(screen.queryByRole('navigation', { name: 'Phân trang' })).not.toBeInTheDocument();
    });

    it('links back to the first page when the page is past the end', async () => {
        vi.mocked(listRestaurants).mockResolvedValue(page<RestaurantListItem>([], { total: 3, page: 9 }));

        await renderPage({ dish: 'pho-bo', page: '9' });

        expect(screen.getByText('Trang này không còn quán nào')).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Về trang đầu' })).toHaveAttribute('href', '/quan-an?dish=pho-bo');
    });

    it('still renders the list when the filter lookups fail', async () => {
        vi.mocked(listDistricts).mockRejectedValue(new Error('down'));
        vi.mocked(listDishes).mockRejectedValue(new Error('down'));

        await renderPage({ district: 'hoan-kiem' });

        expect(screen.getAllByRole('article')).toHaveLength(2);
        expect(within(screen.getByRole('combobox', { name: 'Quận' })).getAllByRole('option')).toHaveLength(1);
        expect(screen.getByRole('link', { name: 'Bỏ lọc hoan-kiem' })).toHaveAttribute('href', '/quan-an');
    });

    it('renders the English page with English labels, prices and /en links', async () => {
        vi.mocked(listRestaurants).mockResolvedValue(page([phoThin, chaCa], { total: 30, page: 2 }));

        await renderPage({ q: 'phở', district: 'hai-ba-trung', maxPrice: '100000', page: '2' }, 'en');

        expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Where to eat in Hanoi');
        expect(screen.getByRole('navigation', { name: 'Breadcrumb' })).toHaveTextContent('Home/Restaurants');
        expect(screen.getByRole('link', { name: 'Home' })).toHaveAttribute('href', '/en');
        expect(screen.getByText('30 restaurants')).toBeInTheDocument();
        expect(screen.getByText('match your filters')).toBeInTheDocument();

        const form = screen.getByRole('search', { name: 'Search and filter restaurants' });
        expect(form).toHaveAttribute('action', '/en/quan-an');
        expect(screen.getByRole('searchbox', { name: 'Search restaurants' })).toHaveAttribute(
            'placeholder',
            'Search by name or address...',
        );
        const price = within(screen.getByRole('combobox', { name: 'Price' }));
        expect(price.getAllByRole('option').map((option) => option.textContent)).toEqual([
            'Any price',
            'Up to 50,000 VND',
            'Up to 100,000 VND',
            'Up to 200,000 VND',
        ]);
        expect(screen.getByRole('button', { name: 'Search' })).toHaveAttribute('type', 'submit');
        expect(screen.getByRole('button', { name: 'Filter' })).toHaveAttribute('type', 'submit');

        const active = within(screen.getByRole('list', { name: 'Active filters' }));
        expect(active.getByRole('link', { name: 'Remove filter “phở”' })).toHaveAttribute(
            'href',
            '/en/quan-an?district=hai-ba-trung&maxPrice=100000',
        );
        expect(active.getByRole('link', { name: 'Remove filter Up to 100,000 VND' })).toBeInTheDocument();
        expect(active.getByRole('link', { name: 'Clear filters' })).toHaveAttribute('href', '/en/quan-an');

        const [first, second] = screen.getAllByRole('article');
        expect(within(first).getByRole('link', { name: 'Phở Thìn Lò Đúc' })).toHaveAttribute(
            'href',
            '/en/quan-an/pho-thin-lo-duc',
        );
        expect(within(first).getByRole('img', { name: 'Photo of Phở Thìn Lò Đúc' })).toBeInTheDocument();
        expect(within(first).getByText('50,000 VND – 80,000 VND')).toBeInTheDocument();
        expect(within(first).getByText('Featured dish:')).toHaveClass('sr-only');
        expect(within(first).getByText('Featured dish:').closest('[lang]')).toBeNull();
        expect(within(first).getByText('Phở bò')).toHaveAttribute('lang', 'vi');
        expect(within(first).getByText('Hai Bà Trưng')).toHaveAttribute('lang', 'vi');
        expect(within(first).getByRole('heading', { level: 2, name: 'Phở Thìn Lò Đúc' })).toHaveAttribute('lang', 'vi');
        expect(within(first).getByText('50,000 VND – 80,000 VND').closest('[lang]')).toBeNull();
        expect(within(second).getByText('No price yet')).toBeInTheDocument();

        const pagination = within(screen.getByRole('navigation', { name: 'Pagination' }));
        expect(pagination.getByRole('link', { name: 'Next' })).toHaveAttribute(
            'href',
            '/en/quan-an?q=ph%E1%BB%9F&district=hai-ba-trung&maxPrice=100000&page=3',
        );
    });

    it('shows the English empty states', async () => {
        vi.mocked(listRestaurants).mockResolvedValue(page<RestaurantListItem>([]));
        await renderPage({}, 'en');

        expect(screen.getByText('No matching restaurants found')).toBeInTheDocument();
        expect(screen.getByText('No restaurants have been featured yet.')).toBeInTheDocument();
        expect(screen.getByText('0 restaurants')).toBeInTheDocument();
    });

    it('shows the English link back to the first page when the page is past the end', async () => {
        vi.mocked(listRestaurants).mockResolvedValue(page<RestaurantListItem>([], { total: 1, page: 4 }));
        await renderPage({ dish: 'pho-bo', page: '4' }, 'en');

        expect(screen.getByText('No more restaurants on this page')).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Back to the first page' })).toHaveAttribute(
            'href',
            '/en/quan-an?dish=pho-bo',
        );
        expect(screen.getByText('1 restaurant')).toBeInTheDocument();
    });

    it('agrees the English filter note with a single matching restaurant', async () => {
        vi.mocked(listRestaurants).mockResolvedValue(page([phoThin]));
        await renderPage({ district: 'hoan-kiem' }, 'en');

        expect(screen.getByText('1 restaurant')).toBeInTheDocument();
        expect(screen.getByText('matches your filters')).toBeInTheDocument();
    });
});
