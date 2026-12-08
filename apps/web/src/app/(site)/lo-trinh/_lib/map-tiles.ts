// Read and validate the map tile URL template and attribution from server environment variables
import 'server-only';
import { requireEnv } from '@/lib/env';

export type MapTiles = { url: string; attribution: string };

export function isValidTileUrl(value: string): boolean {
    if (!value.startsWith('https://') || !['{z}', '{x}', '{y}'].every((part) => value.includes(part))) {
        return false;
    }
    try {
        const url = new URL(value.replace(/\{[a-z]+\}/g, '0'));
        return url.protocol === 'https:' && !url.username && !url.password;
    } catch {
        return false;
    }
}

export function readMapTiles(): MapTiles {
    const url = requireEnv('MAP_TILE_URL').trim();
    const attribution = requireEnv('MAP_TILE_ATTRIBUTION').trim();
    if (!isValidTileUrl(url)) {
        throw new Error('MAP_TILE_URL must be an https:// URL template containing {z}, {x} and {y}');
    }
    if (!attribution) {
        throw new Error('Missing required environment variable: MAP_TILE_ATTRIBUTION');
    }
    return { url, attribution };
}
