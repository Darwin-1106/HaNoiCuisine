// Itinerary form tests: slug autofill, validation, invalid-stop state, add/remove/reorder, POST and PATCH bodies, API errors
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ItineraryForm, type ItineraryFormProps } from '../itinerary-form';
import { draftFromDetail, emptyDraft, emptyStop } from '../itinerary-model';
import { dishOptions, jsonResponse, oneDayAdmin, restaurantOptions } from './fixtures';

const push = vi.fn();
const refresh = vi.fn();

vi.mock('next/navigation', () => ({
    useRouter: () => ({ push, refresh }),
    usePathname: () => '/admin/lo-trinh/1',
}));

const fetchMock = vi.fn();

function renderForm(props: Partial<ItineraryFormProps> = {}) {
    return render(
        <ItineraryForm
            mode="create"
            initial={emptyDraft()}
            restaurants={restaurantOptions}
            dishes={dishOptions}
            {...props}
        />,
    );
}

function renderEdit() {
    return renderForm({ mode: 'edit', itineraryId: 1, initial: draftFromDetail(oneDayAdmin) });
}

function lastRequest() {
    const [url, init] = fetchMock.mock.calls[fetchMock.mock.calls.length - 1];
    return { url, method: init.method, headers: new Headers(init.headers), body: JSON.parse(init.body) };
}

function preview() {
    return within(screen.getByRole('list', { name: 'Xem trước điểm dừng' }))
        .getAllByRole('listitem')
        .map((item) => item.textContent);
}

beforeEach(() => {
    vi.stubGlobal('fetch', fetchMock);
});

describe('ItineraryForm (create)', () => {
    it('fills the slug from the title until the slug is edited by hand', async () => {
        const user = userEvent.setup();
        renderForm();

        await user.type(screen.getByRole('textbox', { name: 'Tiêu đề' }), 'Ăn tối mùa đông, Đống Đa');
        expect(screen.getByRole('textbox', { name: 'Slug' })).toHaveValue('an-toi-mua-dong-dong-da');
        expect(screen.getByText('/lo-trinh/an-toi-mua-dong-dong-da')).toBeInTheDocument();

        await user.clear(screen.getByRole('textbox', { name: 'Slug' }));
        await user.type(screen.getByRole('textbox', { name: 'Slug' }), 'an-toi');
        await user.type(screen.getByRole('textbox', { name: 'Tiêu đề' }), ' nhé');
        expect(screen.getByRole('textbox', { name: 'Slug' })).toHaveValue('an-toi');
    });

    it('marks required fields and shows Vietnamese errors without sending when the info is invalid', async () => {
        const user = userEvent.setup();
        renderForm();

        expect(screen.getByRole('textbox', { name: 'Tiêu đề' })).toBeRequired();
        await user.click(screen.getByRole('button', { name: 'Tạo lộ trình' }));

        expect(screen.getByText('Nhập tiêu đề lộ trình.')).toBeInTheDocument();
        expect(screen.getByText('Nhập slug.')).toBeInTheDocument();
        expect(screen.getByRole('textbox', { name: 'Tiêu đề' })).toHaveAttribute('aria-invalid', 'true');
        expect(screen.getByRole('textbox', { name: 'Tiêu đề' })).toHaveFocus();
        expect(fetchMock).not.toHaveBeenCalled();
    });

    it('shows the invalid-stop state, disables saving and explains which stop is invalid', async () => {
        const user = userEvent.setup();
        renderForm();
        await user.type(screen.getByRole('textbox', { name: 'Tiêu đề' }), 'Sáng phố cổ');

        await user.click(screen.getByRole('button', { name: 'Thêm điểm dừng' }));

        const stop = screen.getByRole('group', { name: 'Điểm dừng 1' });
        expect(within(stop).getByRole('combobox', { name: 'Buổi' })).toHaveFocus();
        expect(within(stop).getByText('Điểm dừng cần có quán hoặc món.')).toBeInTheDocument();
        expect(screen.getByText('1 điểm dừng chưa hợp lệ (điểm 1). Sửa xong mới lưu được.')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Tạo lộ trình' })).toBeDisabled();
        expect(preview()).toEqual(['Điểm 1:SángChưa chọn']);

        await user.selectOptions(within(stop).getByRole('combobox', { name: 'Quán' }), 'Phở Thìn Lò Đúc');

        expect(within(stop).queryByText('Điểm dừng cần có quán hoặc món.')).not.toBeInTheDocument();
        expect(screen.getByText('Mọi điểm dừng đều hợp lệ.')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Tạo lộ trình' })).toBeEnabled();
        expect(preview()).toEqual(['Điểm 1:SángPhở Thìn Lò Đúc']);
    });

    it('rejects start times that are not HH:MM', async () => {
        const user = userEvent.setup();
        renderForm();
        await user.click(screen.getByRole('button', { name: 'Thêm điểm dừng' }));
        const stop = screen.getByRole('group', { name: 'Điểm dừng 1' });
        await user.selectOptions(within(stop).getByRole('combobox', { name: 'Món' }), 'Bún chả');

        await user.type(within(stop).getByRole('textbox', { name: 'Giờ' }), '7:30');
        expect(within(stop).getByText('Giờ cần có dạng HH:MM, ví dụ 07:30.')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Tạo lộ trình' })).toBeDisabled();

        await user.clear(within(stop).getByRole('textbox', { name: 'Giờ' }));
        await user.type(within(stop).getByRole('textbox', { name: 'Giờ' }), '07:30');
        expect(within(stop).queryByText('Giờ cần có dạng HH:MM, ví dụ 07:30.')).not.toBeInTheDocument();
        expect(preview()).toEqual(['Điểm 1:Sáng 07:30Bún chả']);
    });

    it('posts the strict body and opens the new itinerary', async () => {
        const user = userEvent.setup();
        fetchMock.mockResolvedValue(jsonResponse({ itinerary: { ...oneDayAdmin, id: 7 } }, 201));
        renderForm();

        await user.type(screen.getByRole('textbox', { name: 'Tiêu đề' }), ' Sáng phố cổ ');
        await user.type(screen.getByRole('textbox', { name: 'Mô tả' }), 'Ba điểm quanh hồ.');
        await user.click(screen.getByRole('button', { name: 'Thêm điểm dừng' }));
        const stop = screen.getByRole('group', { name: 'Điểm dừng 1' });
        await user.selectOptions(within(stop).getByRole('combobox', { name: 'Buổi' }), 'Buổi trưa');
        await user.selectOptions(within(stop).getByRole('combobox', { name: 'Quán' }), 'Bánh cuốn Bà Hoành');
        await user.selectOptions(within(stop).getByRole('combobox', { name: 'Món' }), 'Bánh cuốn');
        await user.type(within(stop).getByRole('textbox', { name: 'Ghi chú (tối đa 500 ký tự)' }), 'Gọi thêm chả.');
        await user.click(screen.getByRole('button', { name: 'Tạo lộ trình' }));

        await waitFor(() => expect(push).toHaveBeenCalledWith('/admin/lo-trinh/7?da-tao=1'));
        const request = lastRequest();
        expect(request.url).toBe('/api/v1/admin/itineraries');
        expect(request.method).toBe('POST');
        expect(request.headers.get('X-CSRF-Protection')).toBe('1');
        expect(request.body).toEqual({
            title: 'Sáng phố cổ',
            slug: 'sang-pho-co',
            description: 'Ba điểm quanh hồ.',
            stops: [{ timeSlot: 'NOON', startTime: null, restaurantId: 4, dishId: 4, note: 'Gọi thêm chả.' }],
        });
        expect(refresh).not.toHaveBeenCalled();
    });

    it('maps a 409 to the slug field and English field errors to Vietnamese messages', async () => {
        const user = userEvent.setup();
        fetchMock.mockResolvedValueOnce(jsonResponse({ error: 'Slug đã được sử dụng' }, 409)).mockResolvedValueOnce(
            jsonResponse(
                {
                    error: 'Dữ liệu không hợp lệ',
                    details: {
                        formErrors: [],
                        fieldErrors: { title: ['Too big: expected string to have <=250 characters'] },
                    },
                },
                400,
            ),
        );
        renderForm();
        await user.type(screen.getByRole('textbox', { name: 'Tiêu đề' }), '1 ngày ăn gì ở Hà Nội');

        await user.click(screen.getByRole('button', { name: 'Tạo lộ trình' }));
        expect(await screen.findByRole('alert')).toHaveTextContent('Slug đã được sử dụng');
        expect(screen.getByText('Slug đã được sử dụng.')).toBeInTheDocument();
        expect(screen.getByRole('textbox', { name: 'Slug' })).toHaveAttribute('aria-invalid', 'true');

        await user.click(screen.getByRole('button', { name: 'Tạo lộ trình' }));
        expect(await screen.findByText('Tiêu đề cần từ 1 đến 250 ký tự.')).toBeInTheDocument();
        expect(screen.getByRole('alert')).toHaveTextContent('Dữ liệu không hợp lệ');
        expect(push).not.toHaveBeenCalled();
    });

    it('keeps focus on the moved stop and focuses the slot of a new stop', async () => {
        const user = userEvent.setup();
        const stops = ['1', '2', '1'].map((dishId) => ({ ...emptyStop(), dishId }));
        renderForm({ initial: { ...emptyDraft(), stops } });

        await user.click(screen.getByRole('button', { name: 'Đưa điểm dừng 1 xuống' }));
        expect(screen.getByRole('button', { name: 'Đưa điểm dừng 2 xuống' })).toHaveFocus();

        await user.click(screen.getByRole('button', { name: 'Thêm điểm dừng' }));
        expect(
            within(screen.getByRole('group', { name: 'Điểm dừng 4' })).getByRole('combobox', { name: 'Buổi' }),
        ).toHaveFocus();
    });

    it('stops adding at 50 stops', () => {
        const stops = Array.from({ length: 50 }, () => ({ ...emptyStop(), dishId: '1' }));
        renderForm({ initial: { ...emptyDraft(), stops } });

        expect(screen.getByRole('button', { name: 'Thêm điểm dừng' })).toBeDisabled();
        expect(screen.getByText('50 / 50 điểm dừng · đã đạt tối đa')).toBeInTheDocument();
    });
});

describe('ItineraryForm (edit)', () => {
    it('does not send anything when nothing changed', async () => {
        const user = userEvent.setup();
        renderEdit();

        await user.click(screen.getByRole('button', { name: 'Lưu thay đổi' }));

        expect(screen.getByText('Chưa có thay đổi nào để lưu.')).toBeInTheDocument();
        expect(fetchMock).not.toHaveBeenCalled();
    });

    it('patches only the changed title, then confirms and refreshes', async () => {
        const user = userEvent.setup();
        fetchMock.mockResolvedValue(jsonResponse({ itinerary: { ...oneDayAdmin, title: '1 ngày no nê ở Hà Nội' } }));
        renderEdit();

        const title = screen.getByRole('textbox', { name: 'Tiêu đề' });
        await user.clear(title);
        await user.type(title, '1 ngày no nê ở Hà Nội');
        expect(screen.getByRole('textbox', { name: 'Slug' })).toHaveValue('1-ngay-an-gi-o-ha-noi');
        await user.click(screen.getByRole('button', { name: 'Lưu thay đổi' }));

        expect(await screen.findByText('Đã lưu thay đổi.')).toBeInTheDocument();
        const request = lastRequest();
        expect(request.url).toBe('/api/v1/admin/itineraries/1');
        expect(request.method).toBe('PATCH');
        expect(request.body).toEqual({ title: '1 ngày no nê ở Hà Nội' });
        expect(refresh).toHaveBeenCalledTimes(1);

        await user.click(screen.getByRole('button', { name: 'Lưu thay đổi' }));
        expect(screen.getByText('Chưa có thay đổi nào để lưu.')).toBeInTheDocument();
        expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    it('reorders and removes stops, then sends the whole stops list', async () => {
        const user = userEvent.setup();
        fetchMock.mockResolvedValue(jsonResponse({ itinerary: oneDayAdmin }));
        renderEdit();

        expect(screen.getByRole('button', { name: 'Đưa điểm dừng 1 lên' })).toBeDisabled();
        expect(screen.getByRole('button', { name: 'Đưa điểm dừng 2 xuống' })).toBeDisabled();
        await user.click(screen.getByRole('button', { name: 'Đưa điểm dừng 2 lên' }));

        expect(preview()).toEqual(['Điểm 1:TrưaBún chả', 'Điểm 2:Sáng 07:00Phở Thìn Lò Đúc']);
        expect(screen.getByText('Đã chuyển điểm dừng sang vị trí 1.')).toBeInTheDocument();
        expect(
            within(screen.getByRole('group', { name: 'Điểm dừng 1' })).getByRole('combobox', { name: 'Buổi' }),
        ).toHaveFocus();

        await user.click(screen.getByRole('button', { name: 'Thêm điểm dừng' }));
        await user.click(screen.getByRole('button', { name: 'Xoá điểm dừng 3' }));
        expect(screen.getByRole('button', { name: 'Thêm điểm dừng' })).toHaveFocus();
        expect(screen.queryByRole('group', { name: 'Điểm dừng 3' })).not.toBeInTheDocument();

        await user.click(screen.getByRole('button', { name: 'Lưu thay đổi' }));

        await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
        expect(lastRequest().body).toEqual({
            stops: [
                { timeSlot: 'NOON', startTime: null, restaurantId: null, dishId: 2, note: null },
                {
                    timeSlot: 'MORNING',
                    startTime: '07:00',
                    restaurantId: 1,
                    dishId: 1,
                    note: 'Đến trước 7 giờ để tránh xếp hàng.',
                },
            ],
        });
    });

    it('shows the API message when a stop references a missing restaurant or dish', async () => {
        const user = userEvent.setup();
        fetchMock.mockResolvedValue(jsonResponse({ error: 'Nhà hàng hoặc món ăn không tồn tại' }, 400));
        renderEdit();

        await user.selectOptions(
            within(screen.getByRole('group', { name: 'Điểm dừng 2' })).getByRole('combobox', { name: 'Quán' }),
            'Phở gánh Hàng Chiếu (đang ẩn)',
        );
        await user.click(screen.getByRole('button', { name: 'Lưu thay đổi' }));

        expect(await screen.findByRole('alert')).toHaveTextContent('Nhà hàng hoặc món ăn không tồn tại');
        expect(refresh).not.toHaveBeenCalled();
    });

    it('offers to sign in again when the session expired', async () => {
        const user = userEvent.setup();
        fetchMock.mockResolvedValue(jsonResponse({ error: 'Bạn chưa đăng nhập' }, 401));
        renderEdit();

        await user.type(screen.getByRole('textbox', { name: 'Mô tả' }), ' Thêm.');
        await user.click(screen.getByRole('button', { name: 'Lưu thay đổi' }));

        const alert = await screen.findByRole('alert');
        expect(alert).toHaveTextContent('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.');
        expect(within(alert).getByRole('link', { name: 'Đăng nhập lại' })).toHaveAttribute(
            'href',
            '/admin/dang-nhap?next=%2Fadmin%2Flo-trinh%2F1',
        );
    });
});
