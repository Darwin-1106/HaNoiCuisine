// Admin display helpers: short dates (dd/mm/yyyy), name initials and "showing x–y of z" summaries
const shortDate = new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    timeZone: 'Asia/Ho_Chi_Minh',
});

export function formatShortDate(iso: string): string {
    const date = new Date(iso);
    return Number.isNaN(date.getTime()) ? '—' : shortDate.format(date);
}

export function initials(name: string): string {
    const words = name.trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) {
        return '?';
    }
    const letters = words.length === 1 ? words[0].slice(0, 2) : `${words[0][0]}${words[words.length - 1][0]}`;
    return letters.toLocaleUpperCase('vi-VN');
}

export function rangeSummary(page: number, limit: number, count: number, total: number, noun: string): string {
    if (total === 0 || count === 0) {
        return `Không có ${noun} nào ở trang này · tổng ${total.toLocaleString('vi-VN')}`;
    }
    const from = (page - 1) * limit + 1;
    const to = from + count - 1;
    return `Hiển thị ${from.toLocaleString('vi-VN')}–${to.toLocaleString('vi-VN')} trong ${total.toLocaleString('vi-VN')} ${noun}`;
}
