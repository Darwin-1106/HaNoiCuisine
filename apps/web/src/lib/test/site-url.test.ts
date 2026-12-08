// Site URL tests: SITE_URL is read per call, validated as a bare origin and joined with site paths
import { describe, expect, it, vi } from 'vitest';
import { absoluteUrl, siteUrl } from '../site-url';

describe('siteUrl', () => {
    it('returns the configured origin, read at call time', () => {
        vi.stubEnv('SITE_URL', 'https://hanoicuisine.test');
        expect(siteUrl()).toBe('https://hanoicuisine.test');
        vi.stubEnv('SITE_URL', 'http://localhost:3000/');
        expect(siteUrl()).toBe('http://localhost:3000');
    });

    it('fails fast when SITE_URL is missing or not a bare origin', () => {
        vi.stubEnv('SITE_URL', '');
        expect(() => siteUrl()).toThrow('Missing required environment variable: SITE_URL');
        vi.stubEnv('SITE_URL', 'https://hanoicuisine.test/vi');
        expect(() => siteUrl()).toThrow(/SITE_URL must be an http\(s\) origin/);
        vi.stubEnv('SITE_URL', 'javascript:alert(1)');
        expect(() => siteUrl()).toThrow(/SITE_URL/);
    });
});

describe('absoluteUrl', () => {
    it('joins the origin with a site-relative path', () => {
        vi.stubEnv('SITE_URL', 'https://hanoicuisine.test');
        expect(absoluteUrl('/')).toBe('https://hanoicuisine.test/');
        expect(absoluteUrl('/quan-an/pho-thin')).toBe('https://hanoicuisine.test/quan-an/pho-thin');
    });

    it('rejects paths that are not site-relative', () => {
        vi.stubEnv('SITE_URL', 'https://hanoicuisine.test');
        expect(() => absoluteUrl('quan-an')).toThrow(/site-relative/);
        expect(() => absoluteUrl('//evil.test/x')).toThrow(/site-relative/);
    });
});
