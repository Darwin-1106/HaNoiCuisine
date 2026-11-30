// Next config tests: /api proxy from API_BASE_URL, hidden X-Powered-By header, no generated agent files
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

    it('does not send the X-Powered-By header', () => {
        expect(nextConfig.poweredByHeader).toBe(false);
    });

    it('does not let next dev write AGENTS.md into the app', () => {
        expect(nextConfig.agentRules).toBe(false);
    });
});
