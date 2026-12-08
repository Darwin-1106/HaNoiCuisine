// Season helpers: current season from the Hà Nội calendar month, per-season headline and best-month summaries
const SEASON_BY_MONTH: Record<number, string> = {
    1: 'dong',
    2: 'xuan',
    3: 'xuan',
    4: 'xuan',
    5: 'ha',
    6: 'ha',
    7: 'ha',
    8: 'thu',
    9: 'thu',
    10: 'thu',
    11: 'dong',
    12: 'dong',
};

const HEADLINES: Record<string, string> = {
    xuan: 'Mùa xuân Hà Nội: ăn gì cho tươi?',
    ha: 'Mùa hạ Hà Nội: ăn gì cho mát?',
    thu: 'Mùa thu Hà Nội: ăn gì cho thơm?',
    dong: 'Mùa đông Hà Nội: ăn gì cho ấm?',
};

export function hanoiMonth(date: Date): number {
    return Number(new Intl.DateTimeFormat('en-US', { month: 'numeric', timeZone: 'Asia/Ho_Chi_Minh' }).format(date));
}

export function currentSeasonSlug(date: Date): string {
    return SEASON_BY_MONTH[hanoiMonth(date)];
}

export function seasonLabel(name: string): string {
    return `Mùa ${name.toLocaleLowerCase('vi-VN')}`;
}

export function seasonHeadline(slug: string, name: string): string {
    return HEADLINES[slug] ?? `${seasonLabel(name)} Hà Nội: ăn gì?`;
}

export function sharedMonthRange(bestMonths: Array<string | null>): string | null {
    const unique = new Set(bestMonths);
    if (unique.size !== 1) {
        return null;
    }
    const match = /^\s*(\d{1,2})\s*-\s*(\d{1,2})\s*$/.exec(bestMonths[0] ?? '');
    return match ? `ngon nhất từ tháng ${Number(match[1])} đến tháng ${Number(match[2])}` : null;
}
