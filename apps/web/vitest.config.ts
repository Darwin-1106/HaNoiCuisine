// Vitest config for the web app: jsdom, React plugin, @/ alias from tsconfig and Testing Library setup
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
    plugins: [react()],
    resolve: {
        tsconfigPaths: true,
    },
    test: {
        environment: 'jsdom',
        include: ['src/**/*.test.{ts,tsx}', 'test/**/*.test.ts'],
        setupFiles: ['./vitest.setup.ts'],
        mockReset: true,
        restoreMocks: true,
        unstubEnvs: true,
    },
});
