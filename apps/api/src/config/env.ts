// Read required environment variables, failing fast when one is missing or malformed
export function requireEnv(name: string): string {
    const value = process.env[name];
    if (!value) {
        throw new Error(`Missing required environment variable: ${name}`);
    }
    return value;
}

export function requireTrustProxyHops(): number {
    const raw = requireEnv('TRUST_PROXY_HOPS');
    if (!/^\d$/.test(raw)) {
        throw new Error('TRUST_PROXY_HOPS must be a whole number from 0 to 9');
    }
    return Number(raw);
}
