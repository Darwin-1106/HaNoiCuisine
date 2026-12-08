// collectAll tests: pages are requested in order with limit 50 and the walk stops at the total or an empty page
import { describe, expect, it, vi } from 'vitest';
import type { Page } from '@/lib/api/types';
import { collectAll } from '../collect-all';

const pageOf = (items: number[], total: number): Page<number> => ({ items, total, page: 1, limit: 50 });
const range = (from: number, count: number) => Array.from({ length: count }, (_, index) => from + index);

describe('collectAll', () => {
    it('requests pages in order until the total is reached', async () => {
        const fetchPage = vi
            .fn()
            .mockResolvedValueOnce(pageOf(range(1, 50), 120))
            .mockResolvedValueOnce(pageOf(range(51, 50), 120))
            .mockResolvedValueOnce(pageOf(range(101, 20), 120));

        const items = await collectAll(fetchPage);

        expect(items).toEqual(range(1, 120));
        expect(fetchPage.mock.calls).toEqual([
            [{ page: 1, limit: 50 }],
            [{ page: 2, limit: 50 }],
            [{ page: 3, limit: 50 }],
        ]);
    });

    it('stops after one call when everything fits on the first page', async () => {
        const fetchPage = vi.fn().mockResolvedValue(pageOf(range(1, 50), 50));
        expect(await collectAll(fetchPage)).toHaveLength(50);
        expect(fetchPage).toHaveBeenCalledTimes(1);
    });

    it('stops on an empty page even if the total claims more', async () => {
        const fetchPage = vi
            .fn()
            .mockResolvedValueOnce(pageOf(range(1, 50), 500))
            .mockResolvedValueOnce(pageOf([], 500));

        expect(await collectAll(fetchPage)).toHaveLength(50);
        expect(fetchPage).toHaveBeenCalledTimes(2);
    });
});
