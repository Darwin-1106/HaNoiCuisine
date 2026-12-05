// Lookup controller: send cacheable district and tag lists
import type { Request, Response } from 'express';
import * as lookupService from '../services/lookup.service.js';

const cacheControl = 'public, max-age=300';

export async function districts(_req: Request, res: Response) {
    const items = await lookupService.listDistricts();
    res.set('Cache-Control', cacheControl).json({ items });
}

export async function tags(_req: Request, res: Response) {
    const items = await lookupService.listTags();
    res.set('Cache-Control', cacheControl).json({ items });
}
