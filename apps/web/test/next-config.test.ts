// Next config tests: /api proxy from API_BASE_URL, security headers, hidden X-Powered-By header, no generated agent files
import { describe, expect, it, vi } from 'vitest';
import nextConfig from '../next.config';

describe('next.config', () => {
    it('proxies same-origin /api requests to the API origin', async () => {
        vi.stubEnv('API_BASE_URL', 'http://api.test/');

        expect(await nextConfig.rewrites?.()).toEqual([
            { source: '/api/:path*', destination: 'http://api.test/api/:path*' },
        ]);
    });

    it('fails when API_BASE_URL is missing', async () => {
        vi.stubEnv('API_BASE_URL', undefined);

        await expect(nextConfig.rewrites?.()).rejects.toThrow('Missing required environment variable: API_BASE_URL');
    });

    it('fails when API_BASE_URL has a path', async () => {
        vi.stubEnv('API_BASE_URL', 'http://api.test/api');

        await expect(nextConfig.rewrites?.()).rejects.toThrow('must be an http(s) origin');
    });

    it('sends anti-framing, nosniff, referrer and permissions headers on every path', async () => {
        vi.stubEnv('NODE_ENV', 'development');
        const [rule] = (await nextConfig.headers?.()) ?? [];
        const byKey = Object.fromEntries(rule.headers.map((h) => [h.key, h.value]));

        expect(rule.source).toBe('/:path*');
        expect(byKey['X-Frame-Options']).toBe('DENY');
        expect(byKey['X-Content-Type-Options']).toBe('nosniff');
        expect(byKey['Referrer-Policy']).toBe('strict-origin-when-cross-origin');
        expect(byKey['Content-Security-Policy']).toContain("frame-ancestors 'none'");
        expect(byKey['Permissions-Policy']).toContain('camera=()');
        expect(byKey['Strict-Transport-Security']).toBeUndefined();
    });

    it('adds HSTS only in production', async () => {
        vi.stubEnv('NODE_ENV', 'production');
        const [rule] = (await nextConfig.headers?.()) ?? [];

        expect(rule.headers).toContainEqual({
            key: 'Strict-Transport-Security',
            value: 'max-age=63072000; includeSubDomains',
        });
    });

    it('does not send the X-Powered-By header', () => {
        expect(nextConfig.poweredByHeader).toBe(false);
    });

    it('does not let next dev write AGENTS.md into the app', () => {
        expect(nextConfig.agentRules).toBe(false);
    });
});
