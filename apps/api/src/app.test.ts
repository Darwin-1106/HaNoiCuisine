// App security tests: verify response headers and production-only HTTPS policies
import request from 'supertest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createApp } from './app.js';

afterEach(() => {
    vi.unstubAllEnvs();
});

describe('Security headers', () => {
    it.each([
        ['/api/v1/health', 200],
        ['/missing-route', 404],
    ] as const)('protects GET %s responses', async (path, status) => {
        const res = await request(createApp()).get(path);

        expect(res.status).toBe(status);
        expect(res.headers['x-content-type-options']).toBe('nosniff');
        expect(res.headers['x-frame-options']).toBe('SAMEORIGIN');
        expect(res.headers['referrer-policy']).toBe('no-referrer');
        expect(res.headers['content-security-policy']).toContain("object-src 'none'");
        expect(res.headers['x-powered-by']).toBeUndefined();
    });

    it('protects malformed JSON responses and preserves CORS', async () => {
        const res = await request(createApp())
            .post('/api/v1/auth/login')
            .set('Origin', 'test-origin')
            .set('X-CSRF-Protection', '1')
            .set('Content-Type', 'application/json')
            .send('{bad json');

        expect(res.status).toBe(400);
        expect(res.headers['x-content-type-options']).toBe('nosniff');
        expect(res.headers['access-control-allow-origin']).toBe('test-origin');
        expect(res.headers['access-control-allow-credentials']).toBe('true');
    });

    it('enables HSTS and HTTPS upgrades in production', async () => {
        vi.stubEnv('NODE_ENV', 'production');

        const res = await request(createApp()).get('/api/v1/health');

        expect(res.headers['strict-transport-security']).toBe('max-age=31536000; includeSubDomains');
        expect(res.headers['content-security-policy']).toContain('upgrade-insecure-requests');
        expect(res.body).toEqual({ status: 'ok' });
    });

    it('keeps local HTTP usable in development', async () => {
        vi.stubEnv('NODE_ENV', 'development');

        const res = await request(createApp()).get('/api/v1/health');

        expect(res.headers['strict-transport-security']).toBeUndefined();
        expect(res.headers['content-security-policy']).not.toContain('upgrade-insecure-requests');
        expect(res.headers['x-content-type-options']).toBe('nosniff');
    });
});

describe('Global CSRF protection', () => {
    it.each(['post', 'put', 'patch', 'delete'] as const)(
        'protects %s requests outside the auth module',
        async (method) => {
            const app = createApp();
            const rejected = await request(app)[method]('/missing-route');
            expect(rejected.status).toBe(403);
            expect(rejected.body).toEqual({ error: 'Yêu cầu không được phép' });
            expect(rejected.headers['x-content-type-options']).toBe('nosniff');

            const allowed = await request(app)
                [method]('/missing-route')
                .set('Origin', 'test-origin')
                .set('X-CSRF-Protection', '1');
            expect(allowed.status).toBe(404);
        },
    );

    it('allows HEAD requests without CSRF headers', async () => {
        const res = await request(createApp()).head('/api/v1/health');
        expect(res.status).toBe(200);
    });

    it('preserves CORS preflight for the trusted frontend', async () => {
        const res = await request(createApp())
            .options('/api/v1/auth/login')
            .set('Origin', 'test-origin')
            .set('Access-Control-Request-Method', 'POST')
            .set('Access-Control-Request-Headers', 'content-type,x-csrf-protection');

        expect(res.status).toBe(204);
        expect(res.headers['access-control-allow-origin']).toBe('test-origin');
        expect(res.headers['access-control-allow-credentials']).toBe('true');
        expect(res.headers['access-control-allow-headers']).toContain('x-csrf-protection');
    });
});

describe('Trusted proxies', () => {
    it.each([
        ['0', [false, false]],
        ['1', [true, false]],
        ['2', [true, true]],
    ] as const)('with TRUST_PROXY_HOPS=%s trusts only that many hops', (hops, expected) => {
        vi.stubEnv('TRUST_PROXY_HOPS', hops);
        const trust = createApp().get('trust proxy fn') as (address: string, hop: number) => boolean;

        expect([trust('127.0.0.1', 0), trust('127.0.0.1', 1)]).toEqual(expected);
    });

    it.each([undefined, '', '-1', '10', '1.5', 'true', ' 1'])('refuses to start with TRUST_PROXY_HOPS=%j', (value) => {
        vi.stubEnv('TRUST_PROXY_HOPS', value);

        expect(() => createApp()).toThrow(/TRUST_PROXY_HOPS/);
    });
});
