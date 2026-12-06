// Search controller: validate the query, call the service, send cacheable results
import type { Request, Response } from 'express';
import { z } from 'zod';
import { searchQuery } from '../schemas/search.schema.js';
import * as searchService from '../services/search.service.js';

export async function search(req: Request, res: Response) {
    const parsed = searchQuery.safeParse(req.query);
    if (!parsed.success) {
        res.status(400).json({ error: 'Tham số không hợp lệ', details: z.flattenError(parsed.error) });
        return;
    }
    const results = await searchService.search(parsed.data.q);
    res.set('Cache-Control', 'public, max-age=60').json(results);
}
