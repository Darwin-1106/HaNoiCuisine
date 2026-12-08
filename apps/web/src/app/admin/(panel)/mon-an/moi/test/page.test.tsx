// Create-dish page tests: metadata, heading and an empty create form with the create button
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import AdminNewDishPage, { dynamic, metadata } from '../page';

vi.mock('next/navigation', () => ({
    useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));

describe('AdminNewDishPage', () => {
    it('is dynamic and not indexed', () => {
        expect(dynamic).toBe('force-dynamic');
        expect(metadata.title).toBe('Thêm món – Quản trị');
        expect(metadata.robots).toEqual({ index: false, follow: false });
    });

    it('renders an empty create form', () => {
        render(<AdminNewDishPage />);

        expect(screen.getByRole('heading', { level: 1, name: 'Thêm món' })).toBeInTheDocument();
        expect(screen.getByRole('textbox', { name: /Tên món/ })).toHaveValue('');
        expect(screen.getByRole('textbox', { name: /Slug/ })).toHaveValue('');
        expect(screen.getByRole('button', { name: 'Tạo món' })).toBeEnabled();
        expect(screen.getByRole('link', { name: 'Huỷ' })).toHaveAttribute('href', '/admin/mon-an');
        expect(screen.queryByRole('switch')).not.toBeInTheDocument();
    });
});
