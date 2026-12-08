// Site footer tests: footer landmark with the home logo link and the copyright line
import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SiteFooter } from '../site-footer';

describe('SiteFooter', () => {
    it('renders the content info landmark with the logo link and the copyright line', () => {
        render(<SiteFooter />);

        const footer = screen.getByRole('contentinfo');
        expect(within(footer).getByRole('link', { name: 'HàNội Cuisine' })).toHaveAttribute('href', '/');
        expect(footer).toHaveTextContent('© 2026 HàNội Cuisine. Dự án cá nhân về ẩm thực Hà Nội.');
    });
});
