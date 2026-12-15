// Request proxy tests: keeps Vietnamese URLs, serves /en, redirects /vi, never detects, and passes the admin path to the guard
import { unstable_doesMiddlewareMatch } from 'next/experimental/testing/server';
import { NextRequest } from 'next/server';
import { describe, expect, it } from 'vitest';
import proxy, { config } from '../proxy';

function run(path: string, headers: Record<string, string> = {}) {
    return proxy(new NextRequest(`http://localhost:3000${path}`, { headers }));
}

describe('proxy matcher', () => {
    it.each([
        '/',
        '/quan-an',
        '/quan-an/pho-thin',
        '/en',
        '/en/quan-an',
        '/vi/cam-nang',
        '/dang-nhap',
        '/apis-guide',
        '/icons',
        '/admin',
        '/admin/dang-nhap',
        '/admin/quan-an/1',
    ])('runs on %s', (url) => {
        expect(unstable_doesMiddlewareMatch({ config, url })).toBe(true);
    });

    it.each([
        '/api',
        '/api/restaurants',
        '/_next/static/chunk.js',
        '/_next/image',
        '/_vercel/insights',
        '/robots.txt',
        '/sitemap.xml',
        '/icon',
        '/favicon.ico',
        '/images/hoa-tiet-di-tich.webp',
    ])('skips %s', (url) => {
        expect(unstable_doesMiddlewareMatch({ config, url })).toBe(false);
    });
});

describe('proxy', () => {
    it('serves Vietnamese at unprefixed URLs by rewriting to the vi segment', () => {
        const response = run('/quan-an?district=hoan-kiem');

        expect(response.headers.get('location')).toBeNull();
        expect(response.headers.get('x-middleware-request-x-next-intl-locale')).toBe('vi');
        expect(response.headers.get('x-middleware-rewrite')).toBe(
            'http://localhost:3000/vi/quan-an?district=hoan-kiem',
        );
    });

    it('serves English under /en without a redirect', () => {
        const response = run('/en/quan-an');

        expect(response.headers.get('location')).toBeNull();
        expect(response.headers.get('x-middleware-rewrite')).toBeNull();
        expect(response.headers.get('x-middleware-next')).toBe('1');
        expect(response.headers.get('x-middleware-request-x-next-intl-locale')).toBe('en');
    });

    it('redirects the /vi prefix to the unprefixed URL', () => {
        const response = run('/vi/quan-an');

        expect(response.status).toBe(307);
        expect(response.headers.get('location')).toBe('http://localhost:3000/quan-an');
    });

    it('ignores Accept-Language and cookies and sets no locale cookie', () => {
        const response = run('/', { 'accept-language': 'en-US,en;q=0.9', cookie: 'NEXT_LOCALE=en' });

        expect(response.headers.get('location')).toBeNull();
        expect(response.headers.get('x-middleware-rewrite')).toBe('http://localhost:3000/vi');
        expect(response.headers.get('set-cookie')).toBeNull();
    });
});

describe('proxy on admin pages', () => {
    it('passes the requested admin path and query to the guard without locale routing', () => {
        const response = run('/admin/mon-an?q=pho&page=2');

        expect(response.headers.get('location')).toBeNull();
        expect(response.headers.get('x-middleware-rewrite')).toBeNull();
        expect(response.headers.get('x-middleware-next')).toBe('1');
        expect(response.headers.get('x-middleware-request-x-admin-path')).toBe('/admin/mon-an?q=pho&page=2');
        expect(response.headers.get('x-middleware-request-x-next-intl-locale')).toBeNull();
    });

    it('replaces an admin path header sent by the client', () => {
        const response = run('/admin', { 'x-admin-path': 'https://evil.example/admin' });

        expect(response.headers.get('x-middleware-request-x-admin-path')).toBe('/admin');
    });

    it('keeps locale routing for public paths that only start with admin', () => {
        const response = run('/administrator');

        expect(response.headers.get('x-middleware-request-x-admin-path')).toBeNull();
        expect(response.headers.get('x-middleware-rewrite')).toBe('http://localhost:3000/vi/administrator');
    });
});
