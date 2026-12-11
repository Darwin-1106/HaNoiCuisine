// Next.js config: standalone output, Tailwind through Turbopack, a same-origin /api proxy, i18n and security headers
import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';
import { requireOriginEnv } from './src/lib/env';

const SECURITY_HEADERS = [
    { key: 'X-Content-Type-Options', value: 'nosniff' },
    { key: 'X-Frame-Options', value: 'DENY' },
    { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
    { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=()' },
    {
        key: 'Content-Security-Policy',
        value: "frame-ancestors 'none'; base-uri 'self'; object-src 'none'; form-action 'self'",
    },
];

const HSTS = { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' };

const nextConfig: NextConfig = {
    poweredByHeader: false,
    output: 'standalone',
    agentRules: false,
    experimental: {
        globalNotFound: true,
    },
    turbopack: {
        rules: {
            '*.css': {
                loaders: ['@tailwindcss/turbopack'],
                as: '*.css',
            },
        },
    },
    async headers() {
        const headers = process.env.NODE_ENV === 'production' ? [...SECURITY_HEADERS, HSTS] : SECURITY_HEADERS;
        return [{ source: '/:path*', headers }];
    },
    async rewrites() {
        return [
            {
                source: '/api/:path*',
                destination: `${requireOriginEnv('API_BASE_URL')}/api/:path*`,
            },
        ];
    },
};

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');

export default withNextIntl(nextConfig);
