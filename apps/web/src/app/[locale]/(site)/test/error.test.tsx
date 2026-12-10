// Error boundary tests: calm message and retry button in each locale, without error details
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { renderWithIntl } from '@/test/intl';
import ErrorPage from '../error';

describe('ErrorPage', () => {
    it('shows the Vietnamese message and retries', async () => {
        const reset = vi.fn();
        renderWithIntl(<ErrorPage error={new Error('secret detail')} reset={reset} />);

        expect(screen.getByRole('alert')).toHaveTextContent('Máy chủ đang bận hoặc tạm thời không truy cập được.');
        expect(screen.queryByText(/secret detail/)).not.toBeInTheDocument();
        await userEvent.setup().click(screen.getByRole('button', { name: 'Thử lại' }));
        expect(reset).toHaveBeenCalledTimes(1);
    });

    it('shows the English message and retry button', () => {
        renderWithIntl(<ErrorPage error={new Error('x')} reset={vi.fn()} />, { locale: 'en' });

        expect(screen.getByRole('alert')).toHaveTextContent("Couldn't load the data");
        expect(screen.getByRole('alert')).toHaveTextContent('The server is busy or temporarily unavailable.');
        expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
    });
});
