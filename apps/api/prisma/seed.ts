// Seed the database with sample data and an admin account for local development
import { PrismaClient, TimeSlot, Difficulty } from '@prisma/client';
import { PrismaMariaDb } from '@prisma/adapter-mariadb';
import { hashPassword } from '../src/modules/auth/services/password.js';
import { requireEnv } from '../src/config/env.js';

try {
    process.loadEnvFile();
} catch {
    // no .env file: use existing environment variables
}

const prisma = new PrismaClient({ adapter: new PrismaMariaDb(requireEnv('DATABASE_URL')) });

async function main() {
    const adminEmail = requireEnv('SEED_ADMIN_EMAIL');
    const adminPassword = requireEnv('SEED_ADMIN_PASSWORD');

    // 1. Quận
    const districts = [
        { name: 'Hoàn Kiếm', slug: 'hoan-kiem' },
        { name: 'Hai Bà Trưng', slug: 'hai-ba-trung' },
        { name: 'Ba Đình', slug: 'ba-dinh' },
        { name: 'Đống Đa', slug: 'dong-da' },
    ];
    for (const d of districts) {
        await prisma.district.upsert({ where: { slug: d.slug }, update: {}, create: d });
    }

    // 2. Mùa
    const seasons = [
        { name: 'Xuân', slug: 'xuan' },
        { name: 'Hạ', slug: 'ha' },
        { name: 'Thu', slug: 'thu' },
        { name: 'Đông', slug: 'dong' },
    ];
    for (const s of seasons) {
        await prisma.season.upsert({ where: { slug: s.slug }, update: {}, create: s });
    }

    // 3. Món ăn (kèm mùa ngon nhất)
    const dishes = [
        {
            name: 'Phở bò',
            slug: 'pho-bo',
            description: 'Món nước đặc trưng của Hà Nội với nước dùng hầm xương trong và ngọt.',
            season: 'dong',
            months: '10-2',
        },
        {
            name: 'Bún chả',
            slug: 'bun-cha',
            description: 'Chả nướng than hoa ăn kèm bún, rau sống và nước chấm chua ngọt.',
            season: 'ha',
            months: '5-8',
        },
        {
            name: 'Chả cá',
            slug: 'cha-ca',
            description: 'Cá lăng áp chảo với nghệ, thì là, ăn cùng bún và mắm tôm.',
            season: 'dong',
            months: '10-2',
        },
        {
            name: 'Bánh cuốn',
            slug: 'banh-cuon',
            description: 'Lớp bánh gạo mỏng cuốn nhân thịt, mộc nhĩ, ăn với chả và nước chấm.',
            season: 'xuan',
            months: '2-4',
        },
        {
            name: 'Cà phê trứng',
            slug: 'ca-phe-trung',
            description: 'Cà phê pha lòng đỏ trứng đánh bông, béo ngậy.',
            season: 'dong',
            months: '10-2',
        },
        {
            name: 'Cốm làng Vòng',
            slug: 'com-lang-vong',
            description: 'Cốm xanh dẻo thơm, đặc sản mùa thu Hà Nội.',
            season: 'thu',
            months: '8-10',
        },
    ];
    for (const d of dishes) {
        const dish = await prisma.dish.upsert({
            where: { slug: d.slug },
            update: {},
            create: { name: d.name, slug: d.slug, description: d.description },
        });
        const season = await prisma.season.findUniqueOrThrow({ where: { slug: d.season } });
        await prisma.dishSeason.upsert({
            where: { dishId_seasonId: { dishId: dish.id, seasonId: season.id } },
            update: {},
            create: { dishId: dish.id, seasonId: season.id, bestMonths: d.months },
        });
    }

    // 4. Quán ăn (DỮ LIỆU MẪU - kiểm tra lại địa chỉ, giá, toạ độ trước khi công bố)
    const restaurants = [
        {
            name: 'Phở Thìn Lò Đúc',
            slug: 'pho-thin-lo-duc',
            address: '13 Lò Đúc',
            district: 'hai-ba-trung',
            lat: 21.018178,
            lng: 105.8553,
            priceMin: 50000,
            priceMax: 80000,
            openHours: '06:00 - 21:00',
            dish: 'pho-bo',
        },
        {
            name: 'Bún chả Hương Liên',
            slug: 'bun-cha-huong-lien',
            address: '24 Lê Văn Hưu',
            district: 'hai-ba-trung',
            lat: 21.01805,
            lng: 105.853884,
            priceMin: 50000,
            priceMax: 90000,
            openHours: '08:00 - 20:00',
            dish: 'bun-cha',
        },
        {
            name: 'Chả cá Thăng Long',
            slug: 'cha-ca-thang-long',
            address: '21 Đường Thành',
            district: 'hoan-kiem',
            lat: 21.032947,
            lng: 105.846019,
            priceMin: 120000,
            priceMax: 200000,
            openHours: '10:00 - 21:30',
            dish: 'cha-ca',
        },
        {
            name: 'Bánh cuốn Bà Hoành',
            slug: 'banh-cuon-ba-hoanh',
            address: '66 Tô Hiến Thành',
            district: 'hai-ba-trung',
            lat: 21.013543,
            lng: 105.849564,
            priceMin: 30000,
            priceMax: 60000,
            openHours: '06:30 - 21:00',
            dish: 'banh-cuon',
        },
        {
            name: 'Cà phê Giảng',
            slug: 'ca-phe-giang',
            address: '39 Nguyễn Hữu Huân',
            district: 'hoan-kiem',
            lat: 21.033606,
            lng: 105.854622,
            priceMin: 30000,
            priceMax: 50000,
            openHours: '07:00 - 22:00',
            dish: 'ca-phe-trung',
        },
    ];
    for (const r of restaurants) {
        const district = await prisma.district.findUniqueOrThrow({ where: { slug: r.district } });
        const dish = await prisma.dish.findUniqueOrThrow({ where: { slug: r.dish } });
        const restaurant = await prisma.restaurant.upsert({
            where: { slug: r.slug },
            update: {},
            create: {
                name: r.name,
                slug: r.slug,
                address: r.address,
                districtId: district.id,
                lat: r.lat,
                lng: r.lng,
                priceMin: r.priceMin,
                priceMax: r.priceMax,
                openHours: r.openHours,
                description: `Quán nổi tiếng với món ${dish.name}.`,
            },
        });
        await prisma.restaurantDish.upsert({
            where: { restaurantId_dishId: { restaurantId: restaurant.id, dishId: dish.id } },
            update: {},
            create: { restaurantId: restaurant.id, dishId: dish.id, signature: true },
        });
    }

    // 5. Công thức: phở bò
    const pho = await prisma.dish.findUniqueOrThrow({ where: { slug: 'pho-bo' } });
    const existing = await prisma.recipe.findUnique({ where: { slug: 'cach-nau-pho-bo' } });
    if (!existing) {
        await prisma.recipe.create({
            data: {
                dishId: pho.id,
                title: 'Cách nấu phở bò Hà Nội',
                slug: 'cach-nau-pho-bo',
                servings: 4,
                cookMinutes: 240,
                difficulty: Difficulty.HARD,
                stepsJson: [
                    'Chần xương bò, rửa sạch.',
                    'Nướng hành, gừng cho thơm.',
                    'Ninh xương cùng hành, gừng, quế, hồi, thảo quả khoảng 3 giờ.',
                    'Nêm muối, nước mắm cho vừa ăn.',
                    'Chần bánh phở, xếp thịt bò thái mỏng, chan nước dùng nóng.',
                ],
                ingredients: {
                    create: [
                        { name: 'Xương bò', quantity: '1', unit: 'kg' },
                        { name: 'Thịt bò', quantity: '300', unit: 'g' },
                        { name: 'Bánh phở', quantity: '500', unit: 'g' },
                        { name: 'Gừng', quantity: '1', unit: 'củ' },
                        { name: 'Hành tây', quantity: '2', unit: 'củ' },
                    ],
                },
            },
        });
    }

    // 6. Lộ trình 1 ngày
    const itinerary = await prisma.itinerary.upsert({
        where: { slug: '1-ngay-an-gi-o-ha-noi' },
        update: {},
        create: {
            title: '1 ngày ăn gì ở Hà Nội',
            slug: '1-ngay-an-gi-o-ha-noi',
            description: 'Lộ trình ăn uống từ sáng đến tối.',
        },
    });
    const stopsCount = await prisma.itineraryStop.count({ where: { itineraryId: itinerary.id } });
    if (stopsCount === 0) {
        const plan: [number, TimeSlot, string, string, string][] = [
            [1, TimeSlot.MORNING, '07:00', 'pho-thin-lo-duc', 'Bắt đầu ngày mới bằng tô phở nóng.'],
            [2, TimeSlot.NOON, '11:30', 'bun-cha-huong-lien', 'Bún chả cho bữa trưa.'],
            [3, TimeSlot.AFTERNOON, '15:00', 'ca-phe-giang', 'Nghỉ chân với cà phê trứng.'],
            [4, TimeSlot.EVENING, '19:00', 'cha-ca-thang-long', 'Chả cá cho bữa tối.'],
        ];
        for (const [orderNo, timeSlot, startTime, slug, note] of plan) {
            const r = await prisma.restaurant.findUniqueOrThrow({ where: { slug } });
            await prisma.itineraryStop.create({
                data: { itineraryId: itinerary.id, orderNo, timeSlot, startTime, restaurantId: r.id, note },
            });
        }
    }

    // 7. Tài khoản admin
    const adminPasswordHash = await hashPassword(adminPassword);
    const admin = await prisma.user.upsert({
        where: { email: adminEmail },
        update: { passwordHash: adminPasswordHash },
        create: {
            email: adminEmail,
            name: 'Admin',
            role: 'ADMIN',
            passwordHash: adminPasswordHash,
        },
    });
    // 8. Cẩm nang
    const articles = [
        {
            title: 'Ăn sáng ở Hà Nội: nên thử gì?',
            slug: 'an-sang-o-ha-noi',
            summary: 'Những món sáng quen thuộc của người Hà Nội và giờ ăn ngon nhất.',
            contentMd: '## Phở\n\nĂn sớm khi nước dùng còn nóng.\n\n## Bánh cuốn\n\nChọn quán tráng bánh tại chỗ.',
            publishedAt: new Date('2026-10-01T00:00:00Z'),
        },
        {
            title: 'Mẹo đi ăn phố cổ',
            slug: 'meo-di-an-pho-co',
            summary: 'Hỏi giá trước và chọn quán đông người địa phương.',
            contentMd: '## Hỏi giá trước\n\nQuán không có bảng giá thì hỏi trước khi gọi món.',
            publishedAt: new Date('2026-10-10T00:00:00Z'),
        },
        {
            title: 'Mùa thu Hà Nội ăn gì?',
            slug: 'mua-thu-ha-noi-an-gi',
            summary: 'Cốm làng Vòng, sấu: hương vị chỉ có khi thu về.',
            contentMd: '## Cốm làng Vòng\n\nNgon nhất từ tháng 8 đến tháng 10.',
            publishedAt: new Date('2026-10-20T00:00:00Z'),
        },
        {
            title: 'Văn hoá trà đá vỉa hè',
            slug: 'van-hoa-tra-da-via-he',
            summary: 'Bản nháp, chưa đăng.',
            contentMd: '## Trà đá\n\nĐang viết.',
            publishedAt: null,
        },
    ];
    for (const a of articles) {
        await prisma.article.upsert({
            where: { slug: a.slug },
            update: {},
            create: { ...a, authorId: admin.id },
        });
    }

    console.log('Seed xong.');
}

main()
    .catch((e) => {
        console.error(e);
        process.exit(1);
    })
    .finally(() => prisma.$disconnect());
