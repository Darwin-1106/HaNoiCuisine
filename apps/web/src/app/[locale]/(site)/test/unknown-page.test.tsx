// Catch-all page tests: any unknown public path answers 404 inside the site layout
import { notFound } from 'next/navigation';
import { describe, expect, it, vi } from 'vitest';
import UnknownPage from '../[...rest]/page';

vi.mock('next/navigation', () => ({
    notFound: vi.fn(() => {
        throw new Error('NEXT_NOT_FOUND');
    }),
}));

describe('UnknownPage', () => {
    it('calls notFound', () => {
        expect(() => UnknownPage()).toThrow('NEXT_NOT_FOUND');
        expect(notFound).toHaveBeenCalledTimes(1);
    });
});
