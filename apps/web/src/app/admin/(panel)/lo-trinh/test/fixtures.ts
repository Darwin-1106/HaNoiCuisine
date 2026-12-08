// Local admin itinerary fixtures shared by the itinerary page and form tests
import type {
    AdminDishListItem,
    AdminItineraryDetail,
    AdminItineraryListItem,
    AdminRestaurantListItem,
} from '@/lib/api/admin-types';

export const oneDayAdmin: AdminItineraryDetail = {
    id: 1,
    title: '1 ngày ăn gì ở Hà Nội',
    slug: '1-ngay-an-gi-o-ha-noi',
    description: 'Lộ trình ăn uống từ sáng đến tối.',
    stops: [
        {
            id: 11,
            orderNo: 1,
            timeSlot: 'MORNING',
            startTime: '07:00',
            note: 'Đến trước 7 giờ để tránh xếp hàng.',
            restaurant: { id: 1, name: 'Phở Thìn Lò Đúc', slug: 'pho-thin-lo-duc', published: true },
            dish: { id: 1, name: 'Phở bò', slug: 'pho-bo' },
        },
        {
            id: 12,
            orderNo: 2,
            timeSlot: 'NOON',
            startTime: null,
            note: null,
            restaurant: null,
            dish: { id: 2, name: 'Bún chả', slug: 'bun-cha' },
        },
    ],
};

export const oneDayListItem: AdminItineraryListItem = {
    id: 1,
    title: '1 ngày ăn gì ở Hà Nội',
    slug: '1-ngay-an-gi-o-ha-noi',
    stopCount: 4,
};

export const restaurantItems: AdminRestaurantListItem[] = [
    { id: 1, name: 'Phở Thìn Lò Đúc', slug: 'pho-thin-lo-duc', address: '13 Lò Đúc', districtId: 2, published: true },
    {
        id: 4,
        name: 'Bánh cuốn Bà Hoành',
        slug: 'banh-cuon-ba-hoanh',
        address: '66 Tô Hiến Thành',
        districtId: 2,
        published: true,
    },
    {
        id: 6,
        name: 'Phở gánh Hàng Chiếu',
        slug: 'pho-ganh-hang-chieu',
        address: 'Hàng Chiếu',
        districtId: 1,
        published: false,
    },
];

export const dishItems: AdminDishListItem[] = [
    { id: 4, name: 'Bánh cuốn', slug: 'banh-cuon', image: null },
    { id: 2, name: 'Bún chả', slug: 'bun-cha', image: null },
    { id: 1, name: 'Phở bò', slug: 'pho-bo', image: null },
];

export const restaurantOptions = [
    { value: '4', label: 'Bánh cuốn Bà Hoành' },
    { value: '6', label: 'Phở gánh Hàng Chiếu (đang ẩn)' },
    { value: '1', label: 'Phở Thìn Lò Đúc' },
];

export const dishOptions = [
    { value: '4', label: 'Bánh cuốn' },
    { value: '2', label: 'Bún chả' },
    { value: '1', label: 'Phở bò' },
];

export function jsonResponse(body: unknown, status = 200): Response {
    return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
}
