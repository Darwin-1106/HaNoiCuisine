// Pure home helper tests: season pick, labels, links, table rotation math and fan geometry
import { createTranslator } from 'next-intl';
import { describe, expect, it } from 'vitest';
import { seasonLabel as seasonsPageLabel } from '@/app/[locale]/(site)/mon-theo-mua/season';
import { bunCha, phoBo } from '@/test/fixtures';
import { testMessages } from '@/test/messages';
import { arcOffsetPercent, panelAngles, pointAt, upperArcPath, wedgePath } from '../fan-geometry';
import {
    currentSeasonSlug,
    dishEyebrow,
    dishHref,
    pickInitialIndex,
    restaurantsForDishHref,
    seasonLabel,
    toHomeDish,
} from '../home-data';
import { nearestAngle, plateAngle, plateFactors, restingRotation } from '../table-motion';

const dishT = (locale: 'vi' | 'en') =>
    createTranslator({ locale, messages: testMessages[locale], namespace: 'home.dish' });

describe('home data', () => {
    it('maps months to Hà Nội seasons in the Asia/Ho_Chi_Minh time zone', () => {
        expect(currentSeasonSlug(new Date('2026-12-07T03:00:00Z'))).toBe('dong');
        expect(currentSeasonSlug(new Date('2026-03-10T03:00:00Z'))).toBe('xuan');
        expect(currentSeasonSlug(new Date('2026-06-10T03:00:00Z'))).toBe('ha');
        expect(currentSeasonSlug(new Date('2026-09-10T03:00:00Z'))).toBe('thu');
        expect(currentSeasonSlug(new Date('2026-07-31T18:00:00Z'))).toBe('thu');
    });

    it('picks the first in-season dish or falls back to the first dish', () => {
        const dishes = [bunCha, phoBo].map(toHomeDish);
        expect(pickInitialIndex(dishes, new Date('2026-12-07T03:00:00Z'))).toBe(1);
        expect(pickInitialIndex(dishes, new Date('2026-06-07T03:00:00Z'))).toBe(0);
        expect(pickInitialIndex(dishes, new Date('2026-03-07T03:00:00Z'))).toBe(0);
    });

    it('builds season labels and eyebrows', () => {
        const t = dishT('vi');
        expect(seasonLabel({ name: 'Đông', slug: 'dong' }, t)).toBe('Mùa đông');
        expect(seasonLabel({ name: 'Mưa', slug: 'mua' }, t)).toBe('Mùa mưa');
        expect(dishEyebrow(toHomeDish(phoBo), t)).toBe('Món theo mùa · Mùa đông');
        expect(dishEyebrow({ ...toHomeDish(phoBo), seasons: [] }, t)).toBe('Món Hà Nội');
    });

    it('builds English season labels and eyebrows, keeping unknown season names', () => {
        const t = dishT('en');
        expect(seasonLabel({ name: 'Xuân', slug: 'xuan' }, t)).toBe('Spring');
        expect(seasonLabel({ name: 'Hạ', slug: 'ha' }, t)).toBe('Summer');
        expect(seasonLabel({ name: 'Thu', slug: 'thu' }, t)).toBe('Autumn');
        expect(seasonLabel({ name: 'Mưa', slug: 'mua' }, t)).toBe('Mưa');
        expect(dishEyebrow(toHomeDish(phoBo), t)).toBe('Seasonal dish · Winter');
        expect(dishEyebrow({ ...toHomeDish(phoBo), seasons: [] }, t)).toBe('Hanoi dish');
    });

    it('labels an unknown season the same way as the seasonal dishes page in both locales', () => {
        const unknown = { name: 'Mưa', slug: 'mua' };
        for (const locale of ['vi', 'en'] as const) {
            const seasonsT = createTranslator({ locale, messages: testMessages[locale], namespace: 'seasons' });
            expect(seasonLabel(unknown, dishT(locale))).toBe(seasonsPageLabel(unknown, seasonsT));
        }
    });

    it('keeps only the fields the client needs', () => {
        expect(Object.keys(toHomeDish(phoBo)).sort()).toEqual(['description', 'image', 'name', 'seasons', 'slug']);
    });

    it('encodes slugs in links', () => {
        expect(dishHref('pho-bo')).toBe('/mon-an/pho-bo');
        expect(dishHref('a/b?c')).toBe('/mon-an/a%2Fb%3Fc');
        expect(restaurantsForDishHref('a&b')).toBe('/quan-an?dish=a%26b');
    });
});

describe('table motion', () => {
    it('spaces plates evenly from 6 o’clock and brings each one to the front', () => {
        expect(plateAngle(0, 6)).toBe(90);
        expect(plateAngle(2, 6)).toBe(210);
        expect(plateAngle(3, 12) + restingRotation(3, 12)).toBe(90);
    });

    it('sizes plates to the design for six dishes and shrinks them for twelve', () => {
        expect(plateFactors(6)).toEqual({ plate: 0.56, selected: 0.795 });
        const twelve = plateFactors(12);
        expect(twelve.plate).toBeLessThan(0.56);
        expect(twelve.selected).toBeGreaterThan(twelve.plate);
        expect(plateFactors(1)).toEqual({ plate: 0.56, selected: 0.795 });
    });

    it('turns the short way round to the target angle', () => {
        expect(nearestAngle(0, 90)).toBe(90);
        expect(nearestAngle(0, 270)).toBe(-90);
        expect(nearestAngle(350, -300)).toBe(420);
        expect(nearestAngle(725, 0)).toBe(720);
    });
});

describe('fan geometry', () => {
    it('places points on the circle with y pointing down', () => {
        expect(pointAt(600, 660, 560, 270)).toEqual({ x: 600, y: 100 });
        expect(pointAt(600, 660, 100, 180)).toEqual({ x: 500, y: 660 });
    });

    it('gives each of the five panels 36 degrees across the upper half', () => {
        expect(panelAngles(0)).toEqual({ from: 180, to: 216, mid: 198 });
        expect(panelAngles(4)).toEqual({ from: 324, to: 360, mid: 342 });
        expect(arcOffsetPercent(198)).toBe('10%');
        expect(arcOffsetPercent(270)).toBe('50%');
        expect(arcOffsetPercent(342)).toBe('90%');
    });

    it('draws a closed annular wedge and a clockwise upper arc', () => {
        expect(wedgePath(0, 0, 10, 5, 180, 270)).toBe('M -5 0 L -10 0 A 10 10 0 0 1 0 -10 L 0 -5 A 5 5 0 0 0 -5 0 Z');
        expect(upperArcPath(600, 660, 588)).toBe('M 12 660 A 588 588 0 0 1 1188 660');
    });
});
