// Admin 404 tests: the admin root layout has its own Vietnamese not-found boundary with one main and a home link
import { render, screen } from '@testing-library/react';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import AdminNotFound from '../not-found';

describe('AdminNotFound', () => {
    it('sits next to the admin root layout so notFound() under /admin finds it', () => {
        const admin = resolve(process.cwd(), 'src/app/admin');
        expect(existsSync(resolve(admin, 'layout.tsx'))).toBe(true);
        expect(existsSync(resolve(admin, 'not-found.tsx'))).toBe(true);
    });

    it('renders the Vietnamese 404 inside one main without an intl provider', () => {
        render(<AdminNotFound />);

        expect(screen.getAllByRole('main')).toHaveLength(1);
        expect(screen.getByRole('main')).toContainElement(
            screen.getByRole('heading', { level: 1, name: 'Không tìm thấy trang' }),
        );
        expect(screen.getByText('Lỗi 404')).toBeInTheDocument();
        expect(screen.getByText('Trang bạn tìm có thể đã bị đổi tên hoặc không còn nữa.')).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Về trang chủ' })).toHaveAttribute('href', '/');
    });
});
