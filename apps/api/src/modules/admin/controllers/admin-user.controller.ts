// Handle the paginated user list for admins
import type { Request, Response } from 'express';
import { z } from 'zod';
import { listAdminUsersQuery } from '../schemas/admin-user.schema.js';
import { listAdminUsers } from '../services/admin-user.service.js';

export async function list(req: Request, res: Response) {
    const query = listAdminUsersQuery.safeParse(req.query);
    if (!query.success) {
        res.status(400).json({ error: 'Tham số không hợp lệ', details: z.flattenError(query.error) });
        return;
    }

    const result = await listAdminUsers(query.data);
    res.set('Cache-Control', 'no-store').json(result);
}
