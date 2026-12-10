// Admin root layout tests: Vietnamese document with the shared fonts, admin title template and no indexing
import type { ReactElement, ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { ADMIN_ROBOTS } from '@/components/admin/metadata';
import AdminRootLayout, { metadata } from '../layout';

vi.mock('@/app/fonts', () => ({ fontVariables: 'font-test', BODY_CLASSES: 'body-test' }));

type Element = ReactElement<{ children: ReactNode; lang?: string; className?: string }>;

describe('AdminRootLayout', () => {
    it('renders a Vietnamese document with fonts around the admin pages', () => {
        const html = AdminRootLayout({ children: <p>Bảng điều khiển</p> }) as Element;
        const body = html.props.children as Element;

        expect(html.type).toBe('html');
        expect(html.props.lang).toBe('vi');
        expect(html.props.className).toBe('font-test');
        expect(body.props.className).toBe('body-test');
        expect(body.props.children).toEqual(<p>Bảng điều khiển</p>);
    });

    it('keeps the admin title template and robots rules', () => {
        expect(metadata.title).toEqual({ default: 'Quản trị', template: '%s | HaNoiCuisine' });
        expect(metadata.robots).toBe(ADMIN_ROBOTS);
    });
});
