// 404 tests: the root page has one main landmark, the site page relies on the site layout's main
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import SiteNotFound from '@/app/(site)/not-found';
import NotFound from '@/app/not-found';

describe('not-found pages', () => {
    it('renders the root 404 inside a main landmark with a link home', () => {
        render(<NotFound />);

        expect(screen.getByRole('main')).toContainElement(screen.getByRole('heading', { level: 1 }));
        expect(screen.getByRole('link', { name: 'Về trang chủ' })).toHaveAttribute('href', '/');
    });

    it('does not add a second main inside the public site layout', () => {
        render(<SiteNotFound />);

        expect(screen.queryByRole('main')).not.toBeInTheDocument();
        expect(screen.getByRole('heading', { level: 1, name: 'Không tìm thấy trang' })).toBeInTheDocument();
    });
});
