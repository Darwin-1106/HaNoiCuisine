// Home page placeholder tests: single top-level heading with the site name
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import HomePage from '../page';

describe('HomePage', () => {
    it('renders the site name as the only level-one heading', () => {
        render(<HomePage />);

        expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
        expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('HaNoiCuisine');
    });
});
