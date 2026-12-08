// Test fixtures shaped like real API responses, based on the local seed data
import type {
    ArticleDetail,
    DishDetail,
    DishSummary,
    ItineraryDetail,
    Page,
    RecipeDetail,
    RestaurantDetail,
    RestaurantListItem,
    SeasonDetail,
    SeasonListItem,
} from '@/lib/api/types';

export function page<T>(items: T[], overrides: Partial<Page<T>> = {}): Page<T> {
    return { items, total: items.length, page: 1, limit: 12, ...overrides };
}

export const phoBo: DishSummary = {
    id: 1,
    name: 'Phở bò',
    slug: 'pho-bo',
    description: 'Nước dùng xương bò hầm lâu, bánh phở mềm.',
    image: null,
    seasons: [{ bestMonths: '10-2', season: { name: 'Đông', slug: 'dong' } }],
};

export const bunCha: DishSummary = {
    id: 2,
    name: 'Bún chả',
    slug: 'bun-cha',
    description: 'Chả nướng than hoa ăn với bún và nước chấm.',
    image: null,
    seasons: [{ bestMonths: '5-8', season: { name: 'Hạ', slug: 'ha' } }],
};

export const phoBoDetail: DishDetail = {
    ...phoBo,
    originStory: null,
    tags: [],
    restaurants: [
        {
            signature: true,
            restaurant: {
                name: 'Phở Thìn Lò Đúc',
                slug: 'pho-thin-lo-duc',
                address: '13 Lò Đúc',
                priceMin: 50000,
                priceMax: 80000,
                district: { name: 'Hai Bà Trưng', slug: 'hai-ba-trung' },
            },
        },
    ],
    recipes: [
        { title: 'Cách nấu phở bò Hà Nội', slug: 'cach-nau-pho-bo', difficulty: 'HARD', cookMinutes: 240, servings: 4 },
    ],
};

export const phoThin: RestaurantListItem = {
    id: 1,
    name: 'Phở Thìn Lò Đúc',
    slug: 'pho-thin-lo-duc',
    address: '13 Lò Đúc',
    districtId: 2,
    lat: '21.0170',
    lng: '105.8560',
    priceMin: 50000,
    priceMax: 80000,
    openHours: '06:00 - 21:00',
    phone: null,
    description: 'Quán nổi tiếng với món Phở bò.',
    coverImage: null,
    published: true,
    createdAt: '2026-10-01T00:00:00.000Z',
    district: { id: 2, name: 'Hai Bà Trưng', slug: 'hai-ba-trung' },
    dishes: [
        {
            restaurantId: 1,
            dishId: 1,
            signature: true,
            dish: {
                id: 1,
                name: 'Phở bò',
                slug: 'pho-bo',
                description: null,
                originStory: null,
                image: null,
            },
        },
    ],
};

export const phoThinDetail: RestaurantDetail = {
    ...phoThin,
    reviews: [
        {
            id: 2,
            rating: 5,
            comment: 'Nước dùng đậm đà.',
            createdAt: '2026-11-02T03:00:00.000Z',
            user: { name: 'Lan' },
        },
        { id: 1, rating: 4, comment: null, createdAt: '2026-11-01T03:00:00.000Z', user: { name: 'Minh' } },
    ],
};

export const seasons: SeasonListItem[] = [
    { name: 'Xuân', slug: 'xuan', dishCount: 1 },
    { name: 'Hạ', slug: 'ha', dishCount: 1 },
    { name: 'Thu', slug: 'thu', dishCount: 1 },
    { name: 'Đông', slug: 'dong', dishCount: 3 },
];

export const winter: SeasonDetail = {
    name: 'Đông',
    slug: 'dong',
    dishes: [
        { bestMonths: '10-2', dish: { name: 'Phở bò', slug: 'pho-bo', description: null, image: null } },
        { bestMonths: '10-2', dish: { name: 'Chả cá', slug: 'cha-ca', description: null, image: null } },
    ],
};

export const phoRecipe: RecipeDetail = {
    title: 'Cách nấu phở bò Hà Nội',
    slug: 'cach-nau-pho-bo',
    servings: 4,
    cookMinutes: 240,
    difficulty: 'HARD',
    image: null,
    dish: { name: 'Phở bò', slug: 'pho-bo' },
    ingredients: [
        { name: 'Xương bò', quantity: '1', unit: 'kg' },
        { name: 'Gừng', quantity: '1', unit: 'củ' },
    ],
    steps: ['Chần xương bò.', 'Ninh xương 4 tiếng.'],
};

export const autumnArticle: ArticleDetail = {
    title: 'Mùa thu Hà Nội ăn gì?',
    slug: 'mua-thu-ha-noi-an-gi',
    summary: 'Cốm, hồng và những món chỉ có khi gió heo may về.',
    coverImage: null,
    publishedAt: '2026-10-20T00:00:00.000Z',
    author: { name: 'Admin' },
    contentMd: '## Cốm làng Vòng\n\nCốm non gói trong lá sen.',
};

export const oneDay: ItineraryDetail = {
    title: '1 ngày ăn gì ở Hà Nội',
    slug: '1-ngay-an-gi-o-ha-noi',
    description: 'Lộ trình ăn uống từ sáng đến tối.',
    stops: [
        {
            orderNo: 1,
            timeSlot: 'MORNING',
            startTime: '07:00',
            note: 'Bắt đầu ngày mới bằng tô phở nóng.',
            restaurant: {
                name: 'Phở Thìn Lò Đúc',
                slug: 'pho-thin-lo-duc',
                address: '13 Lò Đúc',
                lat: '21.0170',
                lng: '105.8560',
                district: { name: 'Hai Bà Trưng' },
            },
            dish: null,
        },
        {
            orderNo: 2,
            timeSlot: 'NOON',
            startTime: null,
            note: 'Tự chọn một quán bún chả.',
            restaurant: null,
            dish: null,
        },
    ],
};
