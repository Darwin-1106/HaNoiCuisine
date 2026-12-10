// Vitest config for the web app: jsdom, React plugin, @/ alias, no-op server-only, inlined next-intl and test setup
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

export default defineConfig({
    plugins: [react()],
    resolve: {
        tsconfigPaths: true,
        alias: {
            'server-only': fileURLToPath(import.meta.resolve('next/dist/compiled/server-only/empty.js')),
        },
    },
    test: {
        environment: 'jsdom',
        include: ['src/**/*.test.{ts,tsx}', 'test/**/*.test.ts'],
        setupFiles: ['./vitest.setup.ts'],
        mockReset: true,
        restoreMocks: true,
        unstubEnvs: true,
        server: {
            deps: {
                inline: ['next-intl'],
            },
        },
    },
});
