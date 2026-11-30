// Env helper tests: required values, missing values and strict http(s) origin validation
import { describe, expect, it, vi } from 'vitest';
import { requireEnv, requireOriginEnv } from '../env';

describe('requireEnv', () => {
    it('returns the value when the variable is set', () => {
        vi.stubEnv('TEST_VALUE', 'abc');

        expect(requireEnv('TEST_VALUE')).toBe('abc');
    });

    it.each([
        ['missing', undefined],
        ['empty', ''],
    ])('throws when the variable is %s', (_case, value) => {
        vi.stubEnv('TEST_VALUE', value);

        expect(() => requireEnv('TEST_VALUE')).toThrow('Missing required environment variable: TEST_VALUE');
    });
});

describe('requireOriginEnv', () => {
    it.each([
        ['http://api.test', 'http://api.test'],
        ['http://api.test/', 'http://api.test'],
        ['https://api.test:8443', 'https://api.test:8443'],
        ['HTTP://API.TEST', 'http://api.test'],
    ])('accepts %s as the origin %s', (value, origin) => {
        vi.stubEnv('TEST_ORIGIN', value);

        expect(requireOriginEnv('TEST_ORIGIN')).toBe(origin);
    });

    it('throws the missing error when the variable is not set', () => {
        vi.stubEnv('TEST_ORIGIN', undefined);

        expect(() => requireOriginEnv('TEST_ORIGIN')).toThrow('Missing required environment variable: TEST_ORIGIN');
    });

    it('throws when the value is not a URL', () => {
        vi.stubEnv('TEST_ORIGIN', 'api.test');

        expect(() => requireOriginEnv('TEST_ORIGIN')).toThrow('Invalid URL in environment variable: TEST_ORIGIN');
    });

    it.each([
        ['ftp://api.test'],
        ['javascript:alert(1)'],
        ['http://api.test/api'],
        ['http://api.test/?x=1'],
        ['http://api.test/#top'],
        ['http://user:secret@api.test'],
        ['http://user@api.test'],
        ['http://:secret@api.test'],
    ])('rejects %s', (value) => {
        vi.stubEnv('TEST_ORIGIN', value);

        expect(() => requireOriginEnv('TEST_ORIGIN')).toThrow(
            'Environment variable TEST_ORIGIN must be an http(s) origin without path, query or credentials',
        );
    });

    it('rejects an IPv6 literal host, which Next.js rewrites cannot proxy to', () => {
        vi.stubEnv('TEST_ORIGIN', 'http://[::1]:4000');

        expect(() => requireOriginEnv('TEST_ORIGIN')).toThrow(
            'Environment variable TEST_ORIGIN must use a host name or IPv4 address, not an IPv6 literal',
        );
    });
});
