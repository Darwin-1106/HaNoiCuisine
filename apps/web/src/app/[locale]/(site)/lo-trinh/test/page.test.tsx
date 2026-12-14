// Itinerary list page tests: featured itinerary with its stops, other cards, paging params, empty states, metadata and English UI
import { screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getItinerary, listItineraries } from '@/lib/api/public';
import type { ItinerarySummary } from '@/lib/api/types';
import { oneDay, page } from '@/test/fixtures';
import { renderWithIntl } from '@/test/intl';
import ItinerariesPage, { generateMetadata } from '../page';

vi.mock('@/lib/api/public', () => ({ listItineraries: vi.fn(), getItinerary: vi.fn() }));

const oneDaySummary: ItinerarySummary = {
    title: oneDay.title,
    slug: oneDay.slug,
    description: oneDay.description,
    stopCount: 2,
};

const oldQuarter: ItinerarySummary = {
    title: 'Ăn vặt phố cổ',
    slug: 'an-vat-pho-co',
    description: 'Một buổi chiều ăn vặt.',
    stopCount: 5,
};

async function renderPage(searchParams: Record<string, string | string[]> = {}, locale: 'vi' | 'en' = 'vi') {
    const page = await ItinerariesPage({
        params: Promise.resolve({ locale }),
        searchParams: Promise.resolve(searchParams),
    });
    renderWithIntl(page, { locale });
}

beforeEach(() => {
    vi.stubEnv('SITE_URL', 'https://hanoicuisine.test');
});

describe('ItinerariesPage', () => {
    beforeEach(() => {
        vi.mocked(listItineraries).mockResolvedValue(page([oneDaySummary, oldQuarter]));
        vi.mocked(getItinerary).mockResolvedValue({
            ...oneDay,
            stops: [...oneDay.stops, { ...oneDay.stops[0], orderNo: 3, timeSlot: 'EVENING', startTime: '21:00' }],
        });
    });

    it('features the first itinerary with its stops, time range and link', async () => {
        await renderPage();

        expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
        const featured = within(screen.getByRole('region', { name: oneDay.title }));
        expect(featured.getByText('Lộ trình ăn uống từ sáng đến tối.')).toBeInTheDocument();
        expect(featured.getByText('3 điểm dừng')).toBeInTheDocument();
        expect(featured.getByText('7:00 – 21:00')).toBeInTheDocument();
        expect(featured.getByRole('link', { name: 'Xem lộ trình' })).toHaveAttribute(
            'href',
            '/lo-trinh/1-ngay-an-gi-o-ha-noi',
        );

        const stops = within(featured.getByRole('list', { name: 'Các điểm dừng' })).getAllByRole('listitem');
        expect(stops).toHaveLength(3);
        expect(stops[0]).toHaveTextContent('Buổi sáng · 7:00');
        expect(stops[0]).toHaveTextContent('Phở Thìn Lò Đúc');
        expect(stops[1]).toHaveTextContent('Buổi trưa');
        expect(stops[1]).toHaveTextContent('Tự chọn một quán bún chả.');
        expect(getItinerary).toHaveBeenCalledWith('1-ngay-an-gi-o-ha-noi');
    });

    it('lists the other itineraries as cards linking to their detail page', async () => {
        await renderPage();

        const others = within(screen.getByRole('region', { name: 'Lộ trình khác' }));
        const link = others.getByRole('link', { name: 'Ăn vặt phố cổ' });
        expect(link).toHaveAttribute('href', '/lo-trinh/an-vat-pho-co');
        expect(others.getByText('5 điểm dừng')).toBeInTheDocument();
        expect(others.queryByText('Một buổi chiều ăn vặt.')).not.toBeInTheDocument();
    });

    it('requests the first page by default and the requested page otherwise', async () => {
        await renderPage();
        expect(listItineraries).toHaveBeenCalledWith({ page: 1, limit: 12 });

        vi.mocked(listItineraries).mockResolvedValue(page([oldQuarter], { page: 2, total: 13 }));
        await renderPage({ page: '2' });
        expect(listItineraries).toHaveBeenLastCalledWith({ page: 2, limit: 12 });
    });

    it('ignores invalid page params', async () => {
        for (const value of ['0', '-1', '1.5', 'abc', '99999999']) {
            await renderPage({ page: value });
            expect(listItineraries).toHaveBeenLastCalledWith({ page: 1, limit: 12 });
        }
    });

    it('does not feature an itinerary after the first page and links pages', async () => {
        vi.mocked(listItineraries).mockResolvedValue(page([oldQuarter], { page: 2, total: 13 }));
        await renderPage({ page: '2' });

        expect(getItinerary).not.toHaveBeenCalled();
        expect(screen.getByRole('heading', { level: 2, name: 'Tất cả lộ trình' })).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Ăn vặt phố cổ' })).toBeInTheDocument();
        expect(screen.getByRole('navigation', { name: 'Phân trang' })).toBeInTheDocument();
    });

    it('still features the itinerary when its detail cannot be found', async () => {
        vi.mocked(listItineraries).mockResolvedValue(page([oneDaySummary]));
        vi.mocked(getItinerary).mockResolvedValue(null);
        await renderPage();

        const featured = within(screen.getByRole('region', { name: oneDay.title }));
        expect(featured.getByText('2 điểm dừng')).toBeInTheDocument();
        expect(featured.queryByRole('list', { name: 'Các điểm dừng' })).not.toBeInTheDocument();
        expect(screen.queryByRole('region', { name: 'Lộ trình khác' })).not.toBeInTheDocument();
    });

    it('shows an empty state when there are no itineraries', async () => {
        vi.mocked(listItineraries).mockResolvedValue(page([]));
        await renderPage();

        expect(screen.getByText('Chưa có lộ trình nào')).toBeInTheDocument();
        expect(getItinerary).not.toHaveBeenCalled();
    });

    it('offers a way back when the page is past the end', async () => {
        vi.mocked(listItineraries).mockResolvedValue(page([], { page: 5, total: 2 }));
        await renderPage({ page: '5' });

        expect(screen.getByText('Trang này không có lộ trình')).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Về trang đầu' })).toHaveAttribute('href', '/lo-trinh');
    });

    it('does not mark the itinerary content with a lang attribute on Vietnamese pages', async () => {
        await renderPage();

        const featured = within(screen.getByRole('region', { name: oneDay.title }));
        expect(featured.getByRole('heading', { level: 2, name: oneDay.title })).not.toHaveAttribute('lang');
        for (const name of featured.getAllByText('Phở Thìn Lò Đúc')) {
            expect(name).not.toHaveAttribute('lang');
        }
        expect(screen.getByRole('heading', { level: 3, name: 'Ăn vặt phố cổ' })).not.toHaveAttribute('lang');
    });

    it('describes the page in Vietnamese with a canonical url', async () => {
        const metadata = await generateMetadata({ params: Promise.resolve({ locale: 'vi' }) });

        expect(metadata.title).toBe('Lộ trình ăn uống');
        expect(metadata.alternates?.canonical).toBe('https://hanoicuisine.test/lo-trinh');
        expect(metadata.openGraph).toMatchObject({ locale: 'vi_VN' });
    });
});

describe('ItinerariesPage in English', () => {
    beforeEach(() => {
        vi.mocked(listItineraries).mockResolvedValue(page([oneDaySummary, oldQuarter]));
        vi.mocked(getItinerary).mockResolvedValue(oneDay);
    });

    it('renders the English interface and keeps /en on itinerary links', async () => {
        await renderPage({}, 'en');

        expect(screen.getByRole('heading', { level: 1, name: 'Food itineraries' })).toBeInTheDocument();
        const featured = within(screen.getByRole('region', { name: oneDay.title }));
        expect(featured.getByText('Featured itinerary')).toBeInTheDocument();
        expect(featured.getByText('2 stops')).toBeInTheDocument();
        expect(featured.getByRole('link', { name: 'View itinerary' })).toHaveAttribute(
            'href',
            '/en/lo-trinh/1-ngay-an-gi-o-ha-noi',
        );
        const stops = within(featured.getByRole('list', { name: 'Stops' })).getAllByRole('listitem');
        expect(stops[0]).toHaveTextContent('Morning · 7:00');
        expect(stops[1]).toHaveTextContent('Noon');

        const others = within(screen.getByRole('region', { name: 'More itineraries' }));
        expect(others.getByRole('link', { name: 'Ăn vặt phố cổ' })).toHaveAttribute(
            'href',
            '/en/lo-trinh/an-vat-pho-co',
        );
        expect(others.getByText('5 stops')).toBeInTheDocument();
    });

    it('marks the Vietnamese itinerary content with lang="vi" but not the English labels', async () => {
        await renderPage({}, 'en');

        const featured = within(screen.getByRole('region', { name: oneDay.title }));
        expect(featured.getByRole('heading', { level: 2, name: oneDay.title })).toHaveAttribute('lang', 'vi');
        expect(featured.getByText('Lộ trình ăn uống từ sáng đến tối.')).toHaveAttribute('lang', 'vi');
        expect(featured.getByText('Phở Thìn Lò Đúc')).toHaveAttribute('lang', 'vi');
        expect(featured.getByText('Tự chọn một quán bún chả.')).toHaveAttribute('lang', 'vi');
        expect(featured.getByText('Featured itinerary')).not.toHaveAttribute('lang');
        expect(featured.getByText('Morning · 7:00')).not.toHaveAttribute('lang');
        expect(screen.getByRole('heading', { level: 3, name: 'Ăn vặt phố cổ' })).toHaveAttribute('lang', 'vi');
        expect(screen.getByText('5 stops')).not.toHaveAttribute('lang');
    });

    it('uses the singular for one stop and English empty states', async () => {
        vi.mocked(listItineraries).mockResolvedValue(page([{ ...oldQuarter, stopCount: 1 }], { page: 2, total: 13 }));
        await renderPage({ page: '2' }, 'en');
        expect(screen.getByText('1 stop')).toBeInTheDocument();
        expect(screen.getByRole('heading', { level: 2, name: 'All itineraries' })).toBeInTheDocument();
        expect(screen.getByRole('navigation', { name: 'Pagination' })).toBeInTheDocument();

        vi.mocked(listItineraries).mockResolvedValue(page([]));
        await renderPage({}, 'en');
        expect(screen.getByText('No itineraries yet')).toBeInTheDocument();

        vi.mocked(listItineraries).mockResolvedValue(page([], { page: 5, total: 2 }));
        await renderPage({ page: '5' }, 'en');
        expect(screen.getByRole('link', { name: 'Back to the first page' })).toHaveAttribute('href', '/en/lo-trinh');
    });

    it('builds English metadata with an /en canonical and hreflang alternates', async () => {
        const metadata = await generateMetadata({ params: Promise.resolve({ locale: 'en' }) });

        expect(metadata.title).toBe('Food itineraries');
        expect(metadata.alternates?.canonical).toBe('https://hanoicuisine.test/en/lo-trinh');
        expect(metadata.alternates?.languages).toEqual({
            vi: 'https://hanoicuisine.test/lo-trinh',
            en: 'https://hanoicuisine.test/en/lo-trinh',
            'x-default': 'https://hanoicuisine.test/lo-trinh',
        });
        expect(metadata.openGraph).toMatchObject({ locale: 'en_GB' });
    });
});
