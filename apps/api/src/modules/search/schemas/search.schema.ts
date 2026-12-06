// Search schemas: Zod validation for the public search query
import { z } from 'zod';

export const searchQuery = z.object({
    q: z.string().trim().min(1).max(100),
});

export type SearchQuery = z.infer<typeof searchQuery>;
