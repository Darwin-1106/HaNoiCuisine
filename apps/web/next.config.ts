// Next.js config: Tailwind through Turbopack and a same-origin /api proxy to the API server
import type { NextConfig } from 'next';
import { requireOriginEnv } from './src/lib/env';

const nextConfig: NextConfig = {
    poweredByHeader: false,
    agentRules: false,
    turbopack: {
        rules: {
            '*.css': {
                loaders: ['@tailwindcss/turbopack'],
                as: '*.css',
            },
        },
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

export default nextConfig;
