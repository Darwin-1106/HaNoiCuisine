// Map tile env tests: https template validation and fail-fast reading of MAP_TILE_URL and MAP_TILE_ATTRIBUTION
import { describe, expect, it, vi } from 'vitest';
import { isValidTileUrl, readMapTiles } from '../_lib/map-tiles';

const TILE_URL = 'https://tiles.example.test/{z}/{x}/{y}.png';

describe('isValidTileUrl', () => {
    it('accepts https templates with z, x and y', () => {
        expect(isValidTileUrl(TILE_URL)).toBe(true);
        expect(isValidTileUrl('https://{s}.tiles.example.test/{z}/{x}/{y}{r}.png')).toBe(true);
    });

    it('rejects other protocols, missing placeholders and credentials', () => {
        expect(isValidTileUrl('http://tiles.example.test/{z}/{x}/{y}.png')).toBe(false);
        expect(isValidTileUrl('javascript:alert(1)//{z}{x}{y}')).toBe(false);
        expect(isValidTileUrl('//tiles.example.test/{z}/{x}/{y}.png')).toBe(false);
        expect(isValidTileUrl('https://tiles.example.test/{z}/{x}.png')).toBe(false);
        expect(isValidTileUrl('https://tiles.example.test/{x}/{y}.png')).toBe(false);
        expect(isValidTileUrl('https://tiles.example.test/{z}/{y}.png')).toBe(false);
        expect(isValidTileUrl('https://user:pass@tiles.example.test/{z}/{x}/{y}.png')).toBe(false);
        expect(isValidTileUrl('https://')).toBe(false);
    });
});

describe('readMapTiles', () => {
    it('returns the trimmed url and attribution', () => {
        vi.stubEnv('MAP_TILE_URL', ` ${TILE_URL} `);
        vi.stubEnv('MAP_TILE_ATTRIBUTION', ' © Bản đồ ');

        expect(readMapTiles()).toEqual({ url: TILE_URL, attribution: '© Bản đồ' });
    });

    it('fails fast when a variable is missing', () => {
        vi.stubEnv('MAP_TILE_URL', '');
        vi.stubEnv('MAP_TILE_ATTRIBUTION', '© Bản đồ');
        expect(() => readMapTiles()).toThrow('MAP_TILE_URL');

        vi.stubEnv('MAP_TILE_URL', TILE_URL);
        vi.stubEnv('MAP_TILE_ATTRIBUTION', '');
        expect(() => readMapTiles()).toThrow('MAP_TILE_ATTRIBUTION');

        vi.stubEnv('MAP_TILE_ATTRIBUTION', '   ');
        expect(() => readMapTiles()).toThrow('MAP_TILE_ATTRIBUTION');
    });

    it('rejects an invalid tile url', () => {
        vi.stubEnv('MAP_TILE_URL', 'http://tiles.example.test/{z}/{x}/{y}.png');
        vi.stubEnv('MAP_TILE_ATTRIBUTION', '© Bản đồ');
        expect(() => readMapTiles()).toThrow('https://');
    });
});
