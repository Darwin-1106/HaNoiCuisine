// Site footer tests: footer landmark with the site name and copyright line
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SiteFooter } from '../site-footer';

describe('SiteFooter', () => {
    it('renders the content info landmark with the site name and copyright', () => {
        render(<SiteFooter />);

        const footer = screen.getByRole('contentinfo');
        expect(footer).toHaveTextContent('HaNoiCuisine');
        expect(footer).toHaveTextContent('© 2026 HaNoiCuisine');
    });
});
