// Site footer tests: footer landmark with the home logo link and the copyright line in each locale
import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderWithIntl } from '@/test/intl';
import { SiteFooter } from '../site-footer';

describe('SiteFooter', () => {
    it('renders the content info landmark with the logo link and the copyright line', () => {
        renderWithIntl(<SiteFooter />);

        const footer = screen.getByRole('contentinfo');
        expect(within(footer).getByRole('link', { name: 'HàNội Cuisine' })).toHaveAttribute('href', '/');
        expect(footer).toHaveTextContent('© 2026 HàNội Cuisine. Dự án cá nhân về ẩm thực Hà Nội.');
    });

    it('links the logo to the English home page and translates the copyright line', () => {
        renderWithIntl(<SiteFooter />, { locale: 'en' });

        const footer = screen.getByRole('contentinfo');
        expect(within(footer).getByRole('link', { name: 'HàNội Cuisine' })).toHaveAttribute('href', '/en');
        expect(footer).toHaveTextContent('© 2026 HàNội Cuisine. A personal project about Hanoi food.');
    });
});
