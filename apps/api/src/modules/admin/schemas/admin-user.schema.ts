// Validate pagination and name search for the admin user list
import { z } from 'zod';

export const listAdminUsersQuery = z.object({
    page: z.coerce.number().int().min(1).max(10_000).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(12),
    q: z.string().trim().min(1).max(100).optional(),
});

export type ListAdminUsersQuery = z.infer<typeof listAdminUsersQuery>;
