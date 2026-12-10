// Folding fan geometry: points on a circle, annular wedge paths and the five explore panels
export type FanPanelKey = 'restaurants' | 'seasonal' | 'recipes' | 'guides' | 'itineraries';

export type FanPanel = { number: string; key: FanPanelKey; href: string };

export const FAN_PANELS: FanPanel[] = [
    { number: '01', key: 'restaurants', href: '/quan-an' },
    { number: '02', key: 'seasonal', href: '/mon-theo-mua' },
    { number: '03', key: 'recipes', href: '/cong-thuc' },
    { number: '04', key: 'guides', href: '/cam-nang' },
    { number: '05', key: 'itineraries', href: '/lo-trinh' },
];

export const FAN_START = 180;
export const FAN_STEP = 36;

export type Point = { x: number; y: number };

const round = (value: number) => Math.round(value * 100) / 100;

export function pointAt(cx: number, cy: number, r: number, deg: number): Point {
    const rad = (deg * Math.PI) / 180;
    return { x: round(cx + r * Math.cos(rad)), y: round(cy + r * Math.sin(rad)) };
}

export function wedgePath(cx: number, cy: number, outer: number, inner: number, from: number, to: number): string {
    const innerStart = pointAt(cx, cy, inner, from);
    const outerStart = pointAt(cx, cy, outer, from);
    const outerEnd = pointAt(cx, cy, outer, to);
    const innerEnd = pointAt(cx, cy, inner, to);
    return [
        `M ${innerStart.x} ${innerStart.y}`,
        `L ${outerStart.x} ${outerStart.y}`,
        `A ${outer} ${outer} 0 0 1 ${outerEnd.x} ${outerEnd.y}`,
        `L ${innerEnd.x} ${innerEnd.y}`,
        `A ${inner} ${inner} 0 0 0 ${innerStart.x} ${innerStart.y}`,
        'Z',
    ].join(' ');
}

export function upperArcPath(cx: number, cy: number, r: number): string {
    return `M ${round(cx - r)} ${cy} A ${r} ${r} 0 0 1 ${round(cx + r)} ${cy}`;
}

export function panelAngles(index: number): { from: number; to: number; mid: number } {
    const from = FAN_START + index * FAN_STEP;
    return { from, to: from + FAN_STEP, mid: from + FAN_STEP / 2 };
}

export function arcOffsetPercent(mid: number): string {
    return `${Math.round(((mid - FAN_START) / 180) * 1000) / 10}%`;
}
