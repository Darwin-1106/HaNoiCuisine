// App icon tests: a 32px PNG drawing the logo's H mark in the brand and inverse ink token colors
import { render, screen } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { ReactElement } from 'react';
import { describe, expect, it, vi } from 'vitest';
import Icon, { contentType, size } from '../icon';

vi.mock('next/og', () => ({
    ImageResponse: class {
        constructor(
            readonly element: ReactElement,
            readonly options: unknown,
        ) {}
    },
}));

const css = readFileSync(resolve(__dirname, '../globals.css'), 'utf8');

function token(name: string): string {
    const match = new RegExp(`--color-${name}:\\s*(#[0-9a-f]{6});`).exec(css);
    if (!match) {
        throw new Error(`Missing token ${name}`);
    }
    return match[1];
}

function hexToRgb(hex: string): string {
    const [r, g, b] = [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16));
    return `rgb(${r}, ${g}, ${b})`;
}

describe('app icon', () => {
    it('is a 32px PNG', () => {
        expect(size).toEqual({ width: 32, height: 32 });
        expect(contentType).toBe('image/png');
    });

    it('renders the H mark at the icon size in the brand and inverse ink colors', () => {
        const response = Icon() as unknown as { element: ReactElement; options: unknown };

        expect(response.options).toEqual(size);
        render(response.element);
        const mark = screen.getByText('H');
        expect(mark.style.background).toBe(hexToRgb(token('brand')));
        expect(mark.style.color).toBe(hexToRgb(token('ink-inverse')));
        expect(mark).toHaveStyle({ display: 'flex', alignItems: 'center', justifyContent: 'center' });
    });
});
