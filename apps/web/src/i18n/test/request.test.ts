// Request config tests: the routed locale and its messages, Vietnamese for a missing or unknown locale, Hà Nội time
import { describe, expect, it } from 'vitest';
import { messageLoaders } from '../messages';
import getConfig from '../request';

type Factory = (params: { requestLocale: Promise<string | undefined> }) => Promise<Record<string, unknown>>;

const config = getConfig as unknown as Factory;

describe('request config', () => {
    it('uses the routed locale with its messages and the Hà Nội time zone', async () => {
        await expect(config({ requestLocale: Promise.resolve('en') })).resolves.toEqual({
            locale: 'en',
            messages: await messageLoaders.en(),
            timeZone: 'Asia/Ho_Chi_Minh',
        });
    });

    it.each([undefined, 'fr', 'EN'])('falls back to Vietnamese for %j', async (requested) => {
        const result = await config({ requestLocale: Promise.resolve(requested) });

        expect(result.locale).toBe('vi');
        expect(result.messages).toEqual(await messageLoaders.vi());
    });
});
