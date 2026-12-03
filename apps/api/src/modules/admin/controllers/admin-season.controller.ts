// Handle admin season reads and writes
import { Prisma } from '@prisma/client';
import type { Request, Response } from 'express';
import { z } from 'zod';
import { adminSeasonParams, createAdminSeasonBody, updateAdminSeasonBody } from '../schemas/admin-season.schema.js';
import { createAdminSeason, listAdminSeasons, updateAdminSeason } from '../services/admin-season.service.js';

export async function list(_req: Request, res: Response) {
    const result = await listAdminSeasons();
    res.set('Cache-Control', 'no-store').json(result);
}

function sendSeasonWriteError(res: Response, error: unknown) {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === 'P2002') {
            res.status(409).json({ error: 'Slug đã được sử dụng' });
            return;
        }
        if (error.code === 'P2025') {
            res.status(404).json({ error: 'Không tìm thấy mùa' });
            return;
        }
    }

    throw error;
}

export async function create(req: Request, res: Response) {
    const body = createAdminSeasonBody.safeParse(req.body);
    if (!body.success) {
        res.status(400).json({ error: 'Dữ liệu không hợp lệ', details: z.flattenError(body.error) });
        return;
    }

    try {
        const season = await createAdminSeason(body.data);
        res.set('Cache-Control', 'no-store').status(201).json({ season });
    } catch (error) {
        sendSeasonWriteError(res, error);
    }
}

export async function update(req: Request, res: Response) {
    const params = adminSeasonParams.safeParse(req.params);
    if (!params.success) {
        res.status(400).json({ error: 'Tham số không hợp lệ', details: z.flattenError(params.error) });
        return;
    }

    const body = updateAdminSeasonBody.safeParse(req.body);
    if (!body.success) {
        res.status(400).json({ error: 'Dữ liệu không hợp lệ', details: z.flattenError(body.error) });
        return;
    }

    try {
        const season = await updateAdminSeason(params.data.id, body.data);
        res.set('Cache-Control', 'no-store').json({ season });
    } catch (error) {
        sendSeasonWriteError(res, error);
    }
}
