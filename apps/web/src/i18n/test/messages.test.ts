// Message catalogue tests: same namespaces, keys, ICU arguments and tags in Vietnamese and English, no empty strings
import { describe, expect, it } from 'vitest';
import { messageLoaders } from '../messages';
import { messageShape } from './icu';

type Tree = { [key: string]: string | Tree };

const SHAPE_EXCEPTIONS = new Set([
    'common.format.bestMonths',
    'home.dish.season',
    'seasons.label',
    'seasons.summary.months',
]);

function leaves(tree: Tree, prefix = ''): Array<[string, string]> {
    return Object.entries(tree).flatMap(([key, value]) =>
        typeof value === 'string'
            ? [[`${prefix}${key}`, value] as [string, string]]
            : leaves(value, `${prefix}${key}.`),
    );
}

function catalogueProblems(vi: Tree, en: Tree): string[] {
    const viLeaves = new Map(leaves(vi));
    const enLeaves = new Map(leaves(en));
    const problems: string[] = [];
    for (const key of viLeaves.keys()) {
        if (!enLeaves.has(key)) {
            problems.push(`${key}: missing in en`);
        }
    }
    for (const [key, enValue] of enLeaves) {
        const viValue = viLeaves.get(key);
        if (viValue === undefined) {
            problems.push(`${key}: missing in vi`);
            continue;
        }
        if (SHAPE_EXCEPTIONS.has(key)) {
            continue;
        }
        const viShape = messageShape(viValue);
        const enShape = messageShape(enValue);
        if (viShape.args.join() !== enShape.args.join()) {
            problems.push(`${key}: arguments vi [${viShape.args}] en [${enShape.args}]`);
        }
        if (viShape.tags.join() !== enShape.tags.join()) {
            problems.push(`${key}: tags vi [${viShape.tags}] en [${enShape.tags}]`);
        }
    }
    return problems;
}

async function catalogues() {
    return {
        vi: (await messageLoaders.vi()) as unknown as Tree,
        en: (await messageLoaders.en()) as unknown as Tree,
    };
}

describe('message catalogues', () => {
    it('load one object per locale with the same namespaces', async () => {
        const { vi, en } = await catalogues();

        expect(Object.keys(en).sort()).toEqual(Object.keys(vi).sort());
        expect(Object.keys(vi)).toEqual(expect.arrayContaining(['common', 'layout', 'seo', 'restaurants']));
    });

    it('have identical keys, ICU arguments and rich-text tags in every namespace', async () => {
        const { vi, en } = await catalogues();

        expect(catalogueProblems(vi, en)).toEqual([]);
    });

    it('keep the argument exceptions limited to keys that really differ', async () => {
        const { vi, en } = await catalogues();
        const viLeaves = new Map(leaves(vi));
        const enLeaves = new Map(leaves(en));

        for (const key of SHAPE_EXCEPTIONS) {
            const viArgs = messageShape(viLeaves.get(key) ?? '').args;
            const enArgs = messageShape(enLeaves.get(key) ?? '').args;
            expect(enArgs, key).not.toEqual(viArgs);
        }
    });

    it('have no empty or blank strings', async () => {
        const all = await catalogues();
        for (const locale of ['vi', 'en'] as const) {
            for (const [key, value] of leaves(all[locale])) {
                expect(value.trim(), `${locale}: ${key}`).not.toBe('');
            }
        }
    });

    it('report keys, arguments and tags that differ between languages', () => {
        const vi: Tree = {
            a: 'x',
            b: { c: 'y' },
            count: '{count, plural, other {# món}}',
            link: '<link>Đăng nhập</link>',
        };
        const en: Tree = {
            a: 'x',
            b: { d: 'y' },
            count: '{total, plural, one {# dish} other {# dishes}}',
            link: 'Sign in',
        };

        expect(catalogueProblems(vi, en)).toEqual([
            'b.c: missing in en',
            'b.d: missing in vi',
            'count: arguments vi [count] en [total]',
            'link: tags vi [link] en []',
        ]);
        expect(catalogueProblems(vi, vi)).toEqual([]);
    });
});

describe('messageShape', () => {
    it('reads arguments inside plural and select branches and ignores branch text', () => {
        expect(messageShape('{count, plural, one {matches} other {match}} your filters')).toEqual({
            args: ['count'],
            tags: [],
        });
        expect(messageShape('<strong>{count, plural, one {# result} other {# results}}</strong> for “{q}”')).toEqual({
            args: ['count', 'q'],
            tags: ['strong'],
        });
        expect(messageShape('{kind, select, a {Hi {name}} other {Bye}}<br></br>')).toEqual({
            args: ['kind', 'name'],
            tags: ['br'],
        });
        expect(messageShape('{price, number} plain')).toEqual({ args: ['price'], tags: [] });
    });

    it('rejects malformed messages', () => {
        expect(() => messageShape('{count, plural, one {# dish}')).toThrow();
        expect(() => messageShape('text }')).toThrow();
        expect(() => messageShape('{}')).toThrow();
    });
});
