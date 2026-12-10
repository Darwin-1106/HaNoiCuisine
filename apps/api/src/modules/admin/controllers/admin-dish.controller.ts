// Handle admin dish reads and writes
import { Prisma } from '@prisma/client';
import type { Request, Response } from 'express';
import { z } from 'zod';
import {
    adminDishParams,
    adminDishSeasonParams,
    adminDishTagParams,
    createAdminDishBody,
    listAdminDishesQuery,
    saveAdminDishSeasonBody,
    saveAdminDishTagBody,
    updateAdminDishBody,
} from '../schemas/admin-dish.schema.js';
import {
    createAdminDish,
    deleteAdminDish,
    getAdminDishById,
    listAdminDishes,
    removeAdminDishSeason,
    removeAdminDishTag,
    saveAdminDishSeason,
    saveAdminDishTag,
    updateAdminDish,
} from '../services/admin-dish.service.js';

export async function list(req: Request, res: Response) {
    const query = listAdminDishesQuery.safeParse(req.query);
    if (!query.success) {
        res.status(400).json({ error: 'Tham số không hợp lệ', details: z.flattenError(query.error) });
        return;
    }

    const result = await listAdminDishes(query.data);
    res.set('Cache-Control', 'no-store').json(result);
}

export async function detail(req: Request, res: Response) {
    const params = adminDishParams.safeParse(req.params);
    if (!params.success) {
        res.status(400).json({ error: 'Tham số không hợp lệ', details: z.flattenError(params.error) });
        return;
    }

    const dish = await getAdminDishById(params.data.id);
    if (!dish) {
        res.status(404).json({ error: 'Không tìm thấy món ăn' });
        return;
    }

    res.set('Cache-Control', 'no-store').json({ dish });
}

function sendDishWriteError(res: Response, error: unknown) {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === 'P2002') {
            res.status(409).json({ error: 'Slug đã được sử dụng' });
            return;
        }
        if (error.code === 'P2025') {
            res.status(404).json({ error: 'Không tìm thấy món ăn' });
            return;
        }
    }

    throw error;
}

export async function create(req: Request, res: Response) {
    const body = createAdminDishBody.safeParse(req.body);
    if (!body.success) {
        res.status(400).json({ error: 'Dữ liệu không hợp lệ', details: z.flattenError(body.error) });
        return;
    }

    try {
        const dish = await createAdminDish(body.data);
        res.set('Cache-Control', 'no-store').status(201).json({ dish });
    } catch (error) {
        sendDishWriteError(res, error);
    }
}

export async function update(req: Request, res: Response) {
    const params = adminDishParams.safeParse(req.params);
    if (!params.success) {
        res.status(400).json({ error: 'Tham số không hợp lệ', details: z.flattenError(params.error) });
        return;
    }

    const body = updateAdminDishBody.safeParse(req.body);
    if (!body.success) {
        res.status(400).json({ error: 'Dữ liệu không hợp lệ', details: z.flattenError(body.error) });
        return;
    }

    try {
        const dish = await updateAdminDish(params.data.id, body.data);
        res.set('Cache-Control', 'no-store').json({ dish });
    } catch (error) {
        sendDishWriteError(res, error);
    }
}

export async function saveSeason(req: Request, res: Response) {
    const params = adminDishSeasonParams.safeParse(req.params);
    if (!params.success) {
        res.status(400).json({ error: 'Tham số không hợp lệ', details: z.flattenError(params.error) });
        return;
    }

    const body = saveAdminDishSeasonBody.safeParse(req.body);
    if (!body.success) {
        res.status(400).json({ error: 'Dữ liệu không hợp lệ', details: z.flattenError(body.error) });
        return;
    }

    const { id, seasonId } = params.data;
    const dishSeason = await saveAdminDishSeason(id, seasonId, body.data);
    if (dishSeason === null) {
        res.status(404).json({ error: 'Không tìm thấy món ăn hoặc mùa' });
        return;
    }
    res.set('Cache-Control', 'no-store').json({ dishSeason });
}

export async function removeSeason(req: Request, res: Response) {
    const params = adminDishSeasonParams.safeParse(req.params);
    if (!params.success) {
        res.status(400).json({ error: 'Tham số không hợp lệ', details: z.flattenError(params.error) });
        return;
    }

    const { id, seasonId } = params.data;
    await removeAdminDishSeason(id, seasonId);
    res.set('Cache-Control', 'no-store').status(204).end();
}

export async function saveTag(req: Request, res: Response) {
    const params = adminDishTagParams.safeParse(req.params);
    if (!params.success) {
        res.status(400).json({ error: 'Tham số không hợp lệ', details: z.flattenError(params.error) });
        return;
    }

    const body = saveAdminDishTagBody.safeParse(req.body);
    if (!body.success) {
        res.status(400).json({ error: 'Dữ liệu không hợp lệ', details: z.flattenError(body.error) });
        return;
    }

    const { id, tagId } = params.data;
    const dishTag = await saveAdminDishTag(id, tagId);
    if (dishTag === null) {
        res.status(404).json({ error: 'Không tìm thấy món ăn hoặc thẻ' });
        return;
    }
    res.set('Cache-Control', 'no-store').json({ dishTag });
}

export async function removeTag(req: Request, res: Response) {
    const params = adminDishTagParams.safeParse(req.params);
    if (!params.success) {
        res.status(400).json({ error: 'Tham số không hợp lệ', details: z.flattenError(params.error) });
        return;
    }

    const { id, tagId } = params.data;
    await removeAdminDishTag(id, tagId);
    res.set('Cache-Control', 'no-store').status(204).end();
}

export async function remove(req: Request, res: Response) {
    const params = adminDishParams.safeParse(req.params);
    if (!params.success) {
        res.status(400).json({ error: 'Tham số không hợp lệ', details: z.flattenError(params.error) });
        return;
    }

    const result = await deleteAdminDish(params.data.id);
    if (result === 'not-found') {
        res.status(404).json({ error: 'Không tìm thấy món ăn' });
        return;
    }
    if (result === 'in-use') {
        res.status(409).json({ error: 'Món ăn đang được sử dụng' });
        return;
    }
    res.set('Cache-Control', 'no-store').status(204).end();
}
