// Vitest setup: jest-dom matchers, the next-intl/server test double with real messages, DOM and locale reset
import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, vi } from 'vitest';
import { resetServerLocale } from './src/test/next-intl-server';

vi.mock('next-intl/server', () => import('./src/test/next-intl-server'));

afterEach(() => {
    cleanup();
    resetServerLocale();
});
