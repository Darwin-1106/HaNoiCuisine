// Itinerary detail tests: ordered stops with links, time range, map props from env, metadata and notFound
import { render, screen, within } from '@testing-library/react';
import { notFound } from 'next/navigation';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getItinerary } from '@/lib/api/public';
import type { ItineraryDetail, ItineraryStop } from '@/lib/api/types';
import { oneDay } from '@/test/fixtures';
import ItineraryPage, { generateMetadata } from '../[slug]/page';

vi.mock('@/lib/api/public', () => ({ getItinerary: vi.fn() }));
vi.mock('next/navigation', () => ({
    notFound: vi.fn(() => {
        throw new Error('NEXT_NOT_FOUND');
    }),
}));
vi.mock('../_components/route-map-loader', () => ({
    RouteMapLoader: (props: {
        points: Array<{ number: number; name: string }>;
        tileUrl: string;
        attribution: string;
    }) => (
        <div data-testid="route-map" data-tile-url={props.tileUrl} data-attribution={props.attribution}>
            {props.points.map((point) => `${point.number}:${point.name}`).join('|')}
        </div>
    ),
}));

const TILE_URL = 'https://tiles.example.test/{z}/{x}/{y}.png';

const dinner: ItineraryStop = {
    orderNo: 3,
    timeSlot: 'EVENING',
    startTime: '19:00',
    note: 'Gọi thêm nem cua bể.',
    restaurant: {
        name: 'Bún chả Hương Liên',
        slug: 'bun-cha-huong-lien',
        address: '24 Lê Văn Hưu',
        lat: null,
        lng: null,
        district: { name: 'Hai Bà Trưng' },
    },
    dish: { name: 'Bún chả', slug: 'bun-cha' },
};

const snack: ItineraryStop = {
    orderNo: 4,
    timeSlot: 'AFTERNOON',
    startTime: null,
    note: null,
    restaurant: null,
    dish: { name: 'Kem Tràng Tiền', slug: 'kem-trang-tien' },
};

const fullDay: ItineraryDetail = { ...oneDay, stops: [...oneDay.stops, dinner, snack] };

async function renderPage(slug = oneDay.slug) {
    render(await ItineraryPage({ params: Promise.resolve({ slug }) }));
}

beforeEach(() => {
    vi.stubEnv('SITE_URL', 'https://hanoicuisine.test');
});

describe('ItineraryPage', () => {
    beforeEach(() => {
        vi.stubEnv('MAP_TILE_URL', TILE_URL);
        vi.stubEnv('MAP_TILE_ATTRIBUTION', '© Bản đồ');
        vi.mocked(getItinerary).mockResolvedValue(fullDay);
    });

    it('renders the title, description, stop count and time range', async () => {
        await renderPage();

        expect(getItinerary).toHaveBeenCalledWith('1-ngay-an-gi-o-ha-noi');
        expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
        expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(oneDay.title);
        expect(screen.getByText('Lộ trình ăn uống từ sáng đến tối.')).toBeInTheDocument();
        expect(screen.getByText('4 điểm dừng')).toBeInTheDocument();
        expect(screen.getByText('7:00 – 19:00')).toBeInTheDocument();
        const crumbs = within(screen.getByRole('navigation', { name: 'Đường dẫn' }));
        expect(crumbs.getByRole('link', { name: 'Lộ trình' })).toHaveAttribute('href', '/lo-trinh');
    });

    it('lists the stops in order with time, restaurant, address, dish and note', async () => {
        await renderPage();

        const list = within(screen.getByRole('region', { name: 'Các điểm dừng' })).getByRole('list');
        const stops = within(list).getAllByRole('listitem');
        expect(stops).toHaveLength(4);

        const first = within(stops[0]);
        expect(first.getByText('Buổi sáng · 7:00', { selector: 'p' })).toBeInTheDocument();
        expect(first.getByRole('link', { name: 'Phở Thìn Lò Đúc' })).toHaveAttribute(
            'href',
            '/quan-an/pho-thin-lo-duc',
        );
        expect(first.getByText('13 Lò Đúc, Hai Bà Trưng')).toBeInTheDocument();
        expect(first.getByText('Bắt đầu ngày mới bằng tô phở nóng.')).toBeInTheDocument();

        const third = within(stops[2]);
        expect(third.getByText('Buổi tối · 19:00', { selector: 'p' })).toBeInTheDocument();
        expect(third.getByRole('heading', { level: 3, name: 'Bún chả Hương Liên' })).toBeInTheDocument();
        expect(third.getByRole('link', { name: 'Bún chả' })).toHaveAttribute('href', '/mon-an/bun-cha');
        expect(third.getByText(/Món nên gọi/)).toBeInTheDocument();
        expect(third.getByText('Gọi thêm nem cua bể.')).toBeInTheDocument();

        const fourth = within(stops[3]);
        expect(fourth.getByText('Buổi chiều', { selector: 'p' })).toBeInTheDocument();
        expect(fourth.getByRole('link', { name: 'Kem Tràng Tiền' })).toHaveAttribute('href', '/mon-an/kem-trang-tien');
        expect(fourth.queryByText(/Món nên gọi/)).not.toBeInTheDocument();
        expect(fourth.queryByText(/Địa chỉ/)).not.toBeInTheDocument();
    });

    it('shows only the note for a stop with neither restaurant nor dish', async () => {
        await renderPage();

        const stops = within(screen.getByRole('region', { name: 'Các điểm dừng' })).getAllByRole('listitem');
        const second = within(stops[1]);
        expect(second.getByText('Buổi trưa', { selector: 'p' })).toBeInTheDocument();
        expect(second.getByText('Tự chọn một quán bún chả.')).toBeInTheDocument();
        expect(second.queryByRole('link')).not.toBeInTheDocument();
        expect(second.queryByRole('heading')).not.toBeInTheDocument();
    });

    it('passes stops with coordinates and the env tile settings to the map', async () => {
        await renderPage();

        const map = screen.getByTestId('route-map');
        expect(map).toHaveTextContent('1:Phở Thìn Lò Đúc');
        expect(map).not.toHaveTextContent('Bún chả Hương Liên');
        expect(map).toHaveAttribute('data-tile-url', TILE_URL);
        expect(map).toHaveAttribute('data-attribution', '© Bản đồ');
        expect(screen.getByRole('region', { name: 'Lộ trình trên bản đồ' })).toBeInTheDocument();
        expect(screen.getByText('3 điểm dừng chưa có vị trí trên bản đồ.')).toBeInTheDocument();
    });

    it('hides the map and skips the env when no stop has coordinates', async () => {
        vi.stubEnv('MAP_TILE_URL', '');
        vi.mocked(getItinerary).mockResolvedValue({ ...oneDay, stops: [dinner, snack] });
        await renderPage();

        expect(screen.queryByTestId('route-map')).not.toBeInTheDocument();
        expect(screen.queryByText('7:00 – 19:00')).not.toBeInTheDocument();
        expect(screen.getByText('19:00', { selector: 'li' })).toBeInTheDocument();
    });

    it('fails fast when the tile url is not a safe https template', async () => {
        vi.stubEnv('MAP_TILE_URL', 'http://tiles.example.test/{z}/{x}/{y}.png');

        await expect(ItineraryPage({ params: Promise.resolve({ slug: oneDay.slug }) })).rejects.toThrow('MAP_TILE_URL');
    });

    it('says so when the itinerary has no stops', async () => {
        vi.mocked(getItinerary).mockResolvedValue({ ...oneDay, stops: [] });
        await renderPage();

        expect(screen.getByText('Lộ trình này chưa có điểm dừng.')).toBeInTheDocument();
        expect(screen.getByText('0 điểm dừng')).toBeInTheDocument();
        expect(screen.queryByTestId('route-map')).not.toBeInTheDocument();
    });

    it('calls notFound for an unknown slug', async () => {
        vi.mocked(getItinerary).mockResolvedValue(null);

        await expect(renderPage('khong-co')).rejects.toThrow('NEXT_NOT_FOUND');
        expect(getItinerary).toHaveBeenCalledWith('khong-co');
        expect(notFound).toHaveBeenCalled();
    });

    it('calls notFound without hitting the API for an invalid slug', async () => {
        await expect(renderPage('../admin')).rejects.toThrow('NEXT_NOT_FOUND');
        await expect(renderPage('Bad_Slug')).rejects.toThrow('NEXT_NOT_FOUND');
        expect(getItinerary).not.toHaveBeenCalled();
    });
});

describe('generateMetadata', () => {
    it('uses the itinerary title and description', async () => {
        vi.mocked(getItinerary).mockResolvedValue(fullDay);

        await expect(generateMetadata({ params: Promise.resolve({ slug: oneDay.slug }) })).resolves.toMatchObject({
            title: oneDay.title,
            description: 'Lộ trình ăn uống từ sáng đến tối.',
            alternates: { canonical: 'https://hanoicuisine.test/lo-trinh/1-ngay-an-gi-o-ha-noi' },
            openGraph: { title: oneDay.title, locale: 'vi_VN', type: 'website' },
        });
    });

    it('falls back to a generated description and a not-found title', async () => {
        vi.mocked(getItinerary).mockResolvedValue({ ...fullDay, description: null });
        await expect(generateMetadata({ params: Promise.resolve({ slug: oneDay.slug }) })).resolves.toMatchObject({
            title: oneDay.title,
            description: 'Lộ trình ăn uống 4 điểm dừng ở Hà Nội.',
        });

        vi.mocked(getItinerary).mockResolvedValue(null);
        await expect(generateMetadata({ params: Promise.resolve({ slug: 'khong-co' }) })).resolves.toEqual({
            title: 'Không tìm thấy lộ trình',
            robots: { index: false, follow: true },
        });
    });
});
