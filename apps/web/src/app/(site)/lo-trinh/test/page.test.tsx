// Itinerary list page tests: featured itinerary with its stops, other cards, paging params, invalid params and empty states
import { render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getItinerary, listItineraries } from '@/lib/api/public';
import type { ItinerarySummary } from '@/lib/api/types';
import { oneDay, page } from '@/test/fixtures';
import ItinerariesPage from '../page';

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

async function renderPage(searchParams: Record<string, string | string[]> = {}) {
    render(await ItinerariesPage({ searchParams: Promise.resolve(searchParams) }));
}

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
});
