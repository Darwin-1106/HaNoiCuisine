// Restaurant editor tests: slug from name, client validation, POST then redirect, PATCH of changed fields and API errors
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { RestaurantEditor } from '../restaurant-editor';
import { districts, json, phoThin, requestAt } from './fixtures';

const push = vi.fn();
const refresh = vi.fn();

vi.mock('next/navigation', () => ({
    useRouter: () => ({ push, refresh }),
    usePathname: () => '/admin/quan-an/1',
}));

const fetchMock = vi.fn();

const field = (name: RegExp) => screen.getByRole('textbox', { name });

beforeEach(() => {
    vi.stubGlobal('fetch', fetchMock);
});

describe('RestaurantEditor (create)', () => {
    it('fills the slug from the name until the slug is edited by hand', async () => {
        const user = userEvent.setup();
        render(<RestaurantEditor districts={districts} />);

        await user.type(field(/Tên quán/), 'Bún chả Đắc Kim');
        expect(field(/Slug/)).toHaveValue('bun-cha-dac-kim');

        await user.clear(field(/Slug/));
        await user.type(field(/Slug/), 'bun-cha');
        await user.type(field(/Tên quán/), ' 2');
        expect(field(/Slug/)).toHaveValue('bun-cha');
    });

    it('shows Vietnamese field errors and sends nothing when required fields are missing', async () => {
        const user = userEvent.setup();
        render(<RestaurantEditor districts={districts} />);

        await user.click(screen.getByRole('button', { name: 'Tạo quán' }));

        expect(screen.getByText('Kiểm tra lại các trường được đánh dấu.')).toBeInTheDocument();
        expect(field(/Tên quán/)).toHaveAccessibleDescription('Nhập tên quán.');
        expect(screen.getByText('Nhập slug.')).toBeInTheDocument();
        expect(field(/Địa chỉ/)).toHaveAccessibleDescription('Nhập địa chỉ.');
        expect(screen.getByRole('combobox', { name: /Quận/ })).toHaveAccessibleDescription(
            'Chọn một quận trong danh sách.',
        );
        expect(fetchMock).not.toHaveBeenCalled();
    });

    it('creates the restaurant with only accepted fields and opens its edit page', async () => {
        const user = userEvent.setup();
        let resolve: (value: Response) => void = () => {};
        fetchMock.mockReturnValue(new Promise<Response>((done) => (resolve = done)));
        render(<RestaurantEditor districts={districts} />);

        await user.type(field(/Tên quán/), '  Bún chả Hương Liên ');
        await user.selectOptions(screen.getByRole('combobox', { name: /Quận/ }), 'Hai Bà Trưng');
        await user.type(field(/Địa chỉ/), '24 Lê Văn Hưu');
        await user.type(screen.getByRole('textbox', { name: /Giá thấp nhất/ }), '40000');
        await user.type(screen.getByRole('textbox', { name: /Giá cao nhất/ }), '90000');
        await user.click(screen.getByRole('button', { name: 'Tạo quán' }));

        expect(screen.getByRole('button', { name: 'Đang lưu...' })).toBeDisabled();
        expect(requestAt(fetchMock)).toEqual({
            url: '/api/v1/admin/restaurants',
            method: 'POST',
            csrf: '1',
            body: {
                name: 'Bún chả Hương Liên',
                slug: 'bun-cha-huong-lien',
                address: '24 Lê Văn Hưu',
                districtId: 2,
                openHours: null,
                phone: null,
                description: null,
                priceMin: 40000,
                priceMax: 90000,
            },
        });

        resolve(json(201, { restaurant: { ...phoThin, id: 9, dishes: undefined, published: false } }));
        await waitFor(() => expect(push).toHaveBeenCalledWith('/admin/quan-an/9?moi=1'));
        expect(refresh).not.toHaveBeenCalled();
    });

    it('puts a slug conflict next to the slug field', async () => {
        const user = userEvent.setup();
        fetchMock.mockResolvedValue(json(409, { error: 'Slug đã được sử dụng' }));
        render(<RestaurantEditor districts={districts} />);

        await user.type(field(/Tên quán/), 'Phở Thìn');
        await user.selectOptions(screen.getByRole('combobox', { name: /Quận/ }), 'Hoàn Kiếm');
        await user.type(field(/Địa chỉ/), '61 Đinh Tiên Hoàng');
        await user.click(screen.getByRole('button', { name: 'Tạo quán' }));

        await waitFor(() => expect(field(/Slug/)).toHaveAccessibleDescription(/Slug đã được sử dụng/));
        expect(push).not.toHaveBeenCalled();
    });
});

describe('RestaurantEditor (edit)', () => {
    it('sends only the changed fields with PATCH and confirms the save', async () => {
        const user = userEvent.setup();
        fetchMock.mockResolvedValue(json(200, { restaurant: { ...phoThin, phone: '0243 821 2709' } }));
        render(<RestaurantEditor restaurant={phoThin} districts={districts} />);

        await user.type(field(/Điện thoại/), '0243 821 2709');
        await user.click(screen.getByRole('button', { name: 'Lưu thay đổi' }));

        await waitFor(() => expect(screen.getByText('Đã lưu thay đổi.')).toBeInTheDocument());
        expect(requestAt(fetchMock)).toEqual({
            url: '/api/v1/admin/restaurants/1',
            method: 'PATCH',
            csrf: '1',
            body: { phone: '0243 821 2709' },
        });
        expect(refresh).toHaveBeenCalledTimes(1);
    });

    it('sends both prices together and clears optional text with null', async () => {
        const user = userEvent.setup();
        fetchMock.mockResolvedValue(json(200, { restaurant: { ...phoThin, priceMax: 95000, openHours: null } }));
        render(<RestaurantEditor restaurant={phoThin} districts={districts} />);

        const max = screen.getByRole('textbox', { name: /Giá cao nhất/ });
        await user.clear(max);
        await user.type(max, '95000');
        await user.clear(field(/Giờ mở cửa/));
        await user.click(screen.getByRole('button', { name: 'Lưu thay đổi' }));

        await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
        expect(requestAt(fetchMock).body).toEqual({ openHours: null, priceMin: 50000, priceMax: 95000 });
    });

    it('does not call the API when nothing changed', async () => {
        const user = userEvent.setup();
        render(<RestaurantEditor restaurant={phoThin} districts={districts} />);

        await user.click(screen.getByRole('button', { name: 'Lưu thay đổi' }));

        expect(screen.getByText('Chưa có thay đổi nào để lưu.')).toBeInTheDocument();
        expect(fetchMock).not.toHaveBeenCalled();
    });

    it('blocks a price range where the minimum is above the maximum', async () => {
        const user = userEvent.setup();
        render(<RestaurantEditor restaurant={phoThin} districts={districts} />);

        const min = screen.getByRole('textbox', { name: /Giá thấp nhất/ });
        await user.clear(min);
        await user.type(min, '90000');
        await user.click(screen.getByRole('button', { name: 'Lưu thay đổi' }));

        expect(screen.getByRole('textbox', { name: /Giá cao nhất/ })).toHaveAccessibleDescription(
            /Giá cao nhất phải lớn hơn hoặc bằng giá thấp nhất\./,
        );
        expect(fetchMock).not.toHaveBeenCalled();
    });

    it('maps API field errors and the missing-district error to their fields', async () => {
        const user = userEvent.setup();
        fetchMock.mockResolvedValueOnce(
            json(400, {
                error: 'Dữ liệu không hợp lệ',
                details: { formErrors: [], fieldErrors: { address: ['Too big: expected string to have <=300'] } },
            }),
        );
        render(<RestaurantEditor restaurant={phoThin} districts={districts} />);

        await user.type(field(/Địa chỉ/), ', phường Phạm Đình Hổ');
        await user.click(screen.getByRole('button', { name: 'Lưu thay đổi' }));

        await waitFor(() => expect(field(/Địa chỉ/)).toHaveAccessibleDescription('Địa chỉ cần từ 1 đến 300 ký tự.'));
        expect(screen.getByText('Dữ liệu không hợp lệ')).toBeInTheDocument();

        fetchMock.mockResolvedValueOnce(json(400, { error: 'Quận không tồn tại' }));
        await user.click(screen.getByRole('button', { name: 'Lưu thay đổi' }));

        await waitFor(() =>
            expect(screen.getByRole('combobox', { name: /Quận/ })).toHaveAccessibleDescription('Quận không tồn tại'),
        );
    });

    it('offers to sign in again when the session expired', async () => {
        const user = userEvent.setup();
        fetchMock.mockResolvedValue(json(401, { error: 'Bạn chưa đăng nhập' }));
        render(<RestaurantEditor restaurant={phoThin} districts={districts} />);

        await user.type(field(/Giờ mở cửa/), ', 18:00 - 22:00');
        await user.click(screen.getByRole('button', { name: 'Lưu thay đổi' }));

        await waitFor(() => expect(screen.getByText(/Phiên đăng nhập đã hết hạn/)).toBeInTheDocument());
        expect(screen.getByRole('link', { name: 'Đăng nhập lại' })).toHaveAttribute(
            'href',
            '/admin/dang-nhap?next=%2Fadmin%2Fquan-an%2F1',
        );
    });
});
