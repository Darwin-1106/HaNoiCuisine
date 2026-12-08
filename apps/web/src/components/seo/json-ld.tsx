// JSON-LD data block whose serialized JSON escapes "<" so content can never close the script element
export type JsonLdData = Record<string, unknown>;

export function serializeJsonLd(data: JsonLdData): string {
    return JSON.stringify(data).replace(/</g, '\\u003c');
}

export function JsonLd({ data }: { data: JsonLdData }) {
    return <script type="application/ld+json">{serializeJsonLd(data)}</script>;
}
