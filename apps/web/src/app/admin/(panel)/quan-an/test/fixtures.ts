// Shared restaurant admin test data shaped like the seed: districts, restaurants, dishes, tags and a JSON response helper
import type {
    AdminDishListItem,
    AdminDistrict,
    AdminRestaurantDetail,
    AdminRestaurantListItem,
    AdminTagListItem,
} from '@/lib/api/admin-types';

export const districts: AdminDistrict[] = [
    { id: 3, name: 'Ba Đình', slug: 'ba-dinh' },
    { id: 2, name: 'Hai Bà Trưng', slug: 'hai-ba-trung' },
    { id: 1, name: 'Hoàn Kiếm', slug: 'hoan-kiem' },
];

export const restaurantItems: AdminRestaurantListItem[] = [
    {
        id: 1,
        name: 'Phở Thìn Lò Đúc',
        slug: 'pho-thin-lo-duc',
        address: '13 Lò Đúc',
        districtId: 2,
        published: true,
    },
    {
        id: 6,
        name: 'Phở gánh Hàng Chiếu',
        slug: 'pho-ganh-hang-chieu',
        address: '36 Hàng Chiếu',
        districtId: 99,
        published: false,
    },
];

export const phoThin: AdminRestaurantDetail = {
    id: 1,
    name: 'Phở Thìn Lò Đúc',
    slug: 'pho-thin-lo-duc',
    address: '13 Lò Đúc',
    districtId: 2,
    openHours: '06:00 - 21:00',
    phone: null,
    description: 'Quán nổi tiếng với món Phở bò.',
    priceMin: 50000,
    priceMax: 80000,
    published: true,
    dishes: [
        { signature: true, dish: { id: 1, name: 'Phở bò', slug: 'pho-bo' } },
        { signature: false, dish: { id: 7, name: 'Quẩy giòn', slug: 'quay-gion' } },
    ],
};

export const dishItems: AdminDishListItem[] = [
    { id: 3, name: 'Chả cá', slug: 'cha-ca', image: null },
    { id: 1, name: 'Phở bò', slug: 'pho-bo', image: null },
];

export const tagItems: AdminTagListItem[] = [
    { id: 4, name: 'Ăn sáng', slug: 'an-sang', dishCount: 3, restaurantCount: 2 },
    { id: 2, name: 'Gia truyền', slug: 'gia-truyen', dishCount: 0, restaurantCount: 3 },
];

export function json(status: number, body: unknown): Response {
    return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
}

export function requestAt(fetchMock: { mock: { calls: unknown[][] } }, index = -1) {
    const calls = fetchMock.mock.calls;
    const [url, init] = calls.at(index) as [string, RequestInit];
    const headers = new Headers(init.headers);
    return {
        url,
        method: init.method,
        csrf: headers.get('X-CSRF-Protection'),
        body: init.body ? JSON.parse(String(init.body)) : undefined,
    };
}
