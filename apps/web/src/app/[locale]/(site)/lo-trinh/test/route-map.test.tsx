// Leaflet route map tests: labelled region, numbered keyboard-focusable markers, popups, escaped attribution and English labels
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { renderWithIntl } from '@/test/intl';
import type { MapPoint } from '../_lib/itinerary';
import RouteMap, { escapeHtml } from '../_components/route-map';

const points: MapPoint[] = [
    {
        number: 1,
        position: [21.017, 105.856],
        name: 'Phở Thìn Lò Đúc',
        address: '13 Lò Đúc, Hai Bà Trưng',
        when: 'Buổi sáng · 7:00',
    },
    {
        number: 3,
        position: [21.0331, 105.8523],
        name: 'Cà phê Giảng',
        address: '39 Nguyễn Hữu Huân, Hoàn Kiếm',
        when: 'Buổi chiều',
    },
];

const TILE_URL = 'https://tiles.example.test/{z}/{x}/{y}.png';

function renderMap(mapPoints = points, attribution = '© Bản đồ', locale: 'vi' | 'en' = 'vi') {
    return renderWithIntl(<RouteMap points={mapPoints} tileUrl={TILE_URL} attribution={attribution} />, { locale });
}

describe('escapeHtml', () => {
    it('escapes every HTML special character', () => {
        expect(escapeHtml(`<a href="x" onclick='y'>&</a>`)).toBe(
            '&lt;a href=&quot;x&quot; onclick=&#39;y&#39;&gt;&amp;&lt;/a&gt;',
        );
    });
});

describe('RouteMap', () => {
    it('renders a labelled map region with one numbered marker per point', async () => {
        renderMap();

        expect(await screen.findByRole('region', { name: 'Bản đồ các điểm dừng' })).toBeInTheDocument();
        const first = await screen.findByRole('button', { name: 'Điểm 1: Phở Thìn Lò Đúc' });
        const second = screen.getByRole('button', { name: 'Điểm 3: Cà phê Giảng' });
        expect(first).toHaveTextContent('1');
        expect(second).toHaveTextContent('3');
        expect(first).toHaveAttribute('tabindex', '0');
    });

    it('opens the popup of a marker with the keyboard', async () => {
        const user = userEvent.setup();
        renderMap();

        const marker = await screen.findByRole('button', { name: 'Điểm 1: Phở Thìn Lò Đúc' });
        expect(screen.queryByText('13 Lò Đúc, Hai Bà Trưng')).not.toBeInTheDocument();

        marker.focus();
        await user.keyboard(' ');
        await waitFor(() => expect(screen.getByText('13 Lò Đúc, Hai Bà Trưng')).toBeInTheDocument());
        expect(screen.getByText('1. Phở Thìn Lò Đúc')).toBeInTheDocument();
        expect(screen.getByText('Buổi sáng · 7:00')).toBeInTheDocument();

        await user.keyboard(' ');
        await waitFor(() => expect(screen.queryByText('13 Lò Đúc, Hai Bà Trưng')).not.toBeInTheDocument());
    });

    it('opens the popup of a marker with Enter', async () => {
        const user = userEvent.setup();
        renderMap();

        const marker = await screen.findByRole('button', { name: 'Điểm 3: Cà phê Giảng' });
        marker.focus();
        await user.keyboard('{Enter}');
        await waitFor(() => expect(screen.getByText('39 Nguyễn Hữu Huân, Hoàn Kiếm')).toBeInTheDocument());
    });

    it('opens the popup when a marker is clicked', async () => {
        const user = userEvent.setup();
        renderMap();

        await user.click(await screen.findByRole('button', { name: 'Điểm 3: Cà phê Giảng' }));
        await waitFor(() => expect(screen.getByText('39 Nguyễn Hữu Huân, Hoàn Kiếm')).toBeInTheDocument());
    });

    it('renders the attribution as text, never as HTML', async () => {
        const { container } = renderMap(points, '<img src=x onerror=alert(1)> Bản đồ');

        await waitFor(() => expect(container.querySelector('.leaflet-control-attribution')).not.toBeNull());
        const control = container.querySelector('.leaflet-control-attribution')!;
        expect(control.querySelector('img')).toBeNull();
        expect(control).toHaveTextContent('<img src=x onerror=alert(1)> Bản đồ');
    });

    it('centres on a single point without drawing a route', async () => {
        const { container } = renderMap([points[0]]);

        expect(await screen.findByRole('button', { name: 'Điểm 1: Phở Thìn Lò Đúc' })).toBeInTheDocument();
        expect(container.querySelector('.lo-trinh-route')).toBeNull();
    });

    it('labels the region and markers in English', async () => {
        const user = userEvent.setup();
        renderMap(points, '© Map', 'en');

        expect(await screen.findByRole('region', { name: 'Map of the stops' })).toBeInTheDocument();
        const marker = await screen.findByRole('button', { name: 'Stop 1: Phở Thìn Lò Đúc' });
        expect(marker).toHaveAttribute('title', 'Stop 1: Phở Thìn Lò Đúc');
        expect(screen.getByRole('button', { name: 'Stop 3: Cà phê Giảng' })).toBeInTheDocument();

        await user.click(marker);
        await waitFor(() => expect(screen.getByText('13 Lò Đúc, Hai Bà Trưng')).toBeInTheDocument());
    });
});
