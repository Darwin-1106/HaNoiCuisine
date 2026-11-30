// Read required environment variables for the web app, failing fast when one is missing or invalid
export function requireEnv(name: string): string {
    const value = process.env[name];
    if (!value) {
        throw new Error(`Missing required environment variable: ${name}`);
    }
    return value;
}

export function requireOriginEnv(name: string): string {
    const value = requireEnv(name);
    let url: URL;
    try {
        url = new URL(value);
    } catch {
        throw new Error(`Invalid URL in environment variable: ${name}`);
    }
    const isHttp = url.protocol === 'http:' || url.protocol === 'https:';
    const isBareOrigin = url.pathname === '/' && !url.search && !url.hash && !url.username && !url.password;
    if (!isHttp || !isBareOrigin) {
        throw new Error(`Environment variable ${name} must be an http(s) origin without path, query or credentials`);
    }
    if (url.hostname.startsWith('[')) {
        throw new Error(`Environment variable ${name} must use a host name or IPv4 address, not an IPv6 literal`);
    }
    return url.origin;
}
