// Action problem tests: errors become problems, and English replaces Vietnamese API messages by HTTP status
import { createTranslator } from 'next-intl';
import { describe, expect, it } from 'vitest';
import { ApiError } from '@/lib/api/errors';
import { testMessages } from '@/test/messages';
import { problemMessage, statusMessageKey, toProblem } from '../action-problem';

function translator(locale: 'vi' | 'en') {
    return createTranslator({ locale, messages: testMessages[locale], namespace: 'restaurantDetail.problem' });
}

describe('toProblem', () => {
    it('tells expired sessions, API errors and network failures apart', () => {
        expect(toProblem(new ApiError(401, 'Bạn chưa đăng nhập'))).toEqual({ kind: 'session' });
        expect(toProblem(new ApiError(404, 'Không tìm thấy quán'))).toEqual({
            kind: 'api',
            status: 404,
            message: 'Không tìm thấy quán',
        });
        expect(toProblem(new TypeError('Failed to fetch'))).toEqual({ kind: 'network' });
    });
});

describe('statusMessageKey', () => {
    it('maps known statuses and falls back to a generic key', () => {
        expect(statusMessageKey(400)).toBe('badRequest');
        expect(statusMessageKey(422)).toBe('badRequest');
        expect(statusMessageKey(403)).toBe('forbidden');
        expect(statusMessageKey(404)).toBe('notFound');
        expect(statusMessageKey(409)).toBe('conflict');
        expect(statusMessageKey(429)).toBe('tooManyRequests');
        expect(statusMessageKey(500)).toBe('server');
        expect(statusMessageKey(503)).toBe('server');
        expect(statusMessageKey(418)).toBe('generic');
    });
});

describe('problemMessage', () => {
    it('keeps the API message in Vietnamese', () => {
        const t = translator('vi');

        expect(problemMessage({ kind: 'api', status: 404, message: 'Không tìm thấy quán' }, 'vi', t)).toBe(
            'Không tìm thấy quán',
        );
        expect(problemMessage({ kind: 'api', status: 500, message: '' }, 'vi', t)).toBe(
            testMessages.vi.restaurantDetail.problem.status.server,
        );
        expect(problemMessage({ kind: 'session' }, 'vi', t)).toBe(
            'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.',
        );
        expect(problemMessage({ kind: 'network' }, 'vi', t)).toBe('Không kết nối được máy chủ, vui lòng thử lại.');
    });

    it('uses English messages by status instead of the Vietnamese API text', () => {
        const t = translator('en');

        expect(problemMessage({ kind: 'api', status: 404, message: 'Không tìm thấy quán' }, 'en', t)).toBe(
            "This item couldn't be found. It may have been removed.",
        );
        expect(problemMessage({ kind: 'api', status: 409, message: 'Xung đột' }, 'en', t)).toBe(
            'Something changed in the meantime. Reload the page and try again.',
        );
        expect(problemMessage({ kind: 'api', status: 400, message: 'Dữ liệu không hợp lệ' }, 'en', t)).toBe(
            "Some details aren't valid. Please check them and try again.",
        );
        expect(problemMessage({ kind: 'api', status: 403, message: 'Không có quyền' }, 'en', t)).toBe(
            "You don't have permission to do that.",
        );
        expect(problemMessage({ kind: 'api', status: 429, message: 'Quá nhiều yêu cầu' }, 'en', t)).toBe(
            'Too many requests. Please wait a moment and try again.',
        );
        expect(problemMessage({ kind: 'api', status: 503, message: 'Lỗi máy chủ' }, 'en', t)).toBe(
            'The server ran into a problem. Please try again later.',
        );
        expect(problemMessage({ kind: 'api', status: 418, message: 'Lỗi lạ' }, 'en', t)).toBe(
            'Something went wrong. Please try again.',
        );
        expect(problemMessage({ kind: 'session' }, 'en', t)).toBe('Your session has expired. Please sign in again.');
        expect(problemMessage({ kind: 'network' }, 'en', t)).toBe("Couldn't reach the server. Please try again.");
    });
});
