// Shapes of the public, auth, review and favorite API responses the web app reads
export type Page<T> = { items: T[]; total: number; page: number; limit: number };

export type Difficulty = 'EASY' | 'MEDIUM' | 'HARD';
export type TimeSlot = 'MORNING' | 'NOON' | 'AFTERNOON' | 'EVENING';
export type Role = 'USER' | 'ADMIN';

export type District = { id: number; name: string; slug: string };
export type Tag = { id: number; name: string; slug: string };

export type DishLink = {
    id: number;
    name: string;
    slug: string;
    description: string | null;
    originStory: string | null;
    image: string | null;
};

export type RestaurantListItem = {
    id: number;
    name: string;
    slug: string;
    address: string;
    districtId: number;
    lat: string | null;
    lng: string | null;
    priceMin: number | null;
    priceMax: number | null;
    openHours: string | null;
    phone: string | null;
    description: string | null;
    coverImage: string | null;
    published: boolean;
    createdAt: string;
    district: District;
    dishes: Array<{ restaurantId: number; dishId: number; signature: boolean; dish: DishLink }>;
};

export type Review = {
    id: number;
    rating: number;
    comment: string | null;
    createdAt: string;
    user: { name: string };
};

export type RestaurantDetail = RestaurantListItem & { reviews: Review[] };

export type DishSeason = { bestMonths: string | null; season: { name: string; slug: string } };

export type DishSummary = {
    id: number;
    name: string;
    slug: string;
    description: string | null;
    image: string | null;
    seasons: DishSeason[];
};

export type DishDetail = DishSummary & {
    originStory: string | null;
    tags: Array<{ tag: { name: string; slug: string } }>;
    restaurants: Array<{
        signature: boolean;
        restaurant: {
            name: string;
            slug: string;
            address: string;
            priceMin: number | null;
            priceMax: number | null;
            district: { name: string; slug: string };
        };
    }>;
    recipes: Array<{
        title: string;
        slug: string;
        difficulty: Difficulty;
        cookMinutes: number | null;
        servings: number;
    }>;
};

export type SeasonListItem = { name: string; slug: string; dishCount: number };

export type SeasonDetail = {
    name: string;
    slug: string;
    dishes: Array<{
        bestMonths: string | null;
        dish: { name: string; slug: string; description: string | null; image: string | null };
    }>;
};

export type RecipeSummary = {
    title: string;
    slug: string;
    servings: number;
    cookMinutes: number | null;
    difficulty: Difficulty;
    image: string | null;
    dish: { name: string; slug: string };
};

export type RecipeDetail = RecipeSummary & {
    ingredients: Array<{ name: string; quantity: string | null; unit: string | null }>;
    steps: string[];
};

export type ArticleSummary = {
    title: string;
    slug: string;
    summary: string | null;
    coverImage: string | null;
    publishedAt: string;
    author: { name: string } | null;
};

export type ArticleDetail = ArticleSummary & { contentMd: string };

export type ItinerarySummary = { title: string; slug: string; description: string | null; stopCount: number };

export type ItineraryStop = {
    orderNo: number;
    timeSlot: TimeSlot;
    startTime: string | null;
    note: string | null;
    restaurant: null | {
        name: string;
        slug: string;
        address: string;
        lat: string | null;
        lng: string | null;
        district: { name: string };
    };
    dish: null | { name: string; slug: string };
};

export type ItineraryDetail = {
    title: string;
    slug: string;
    description: string | null;
    stops: ItineraryStop[];
};

export type SearchResults = {
    restaurants: Array<{ name: string; slug: string }>;
    dishes: Array<{ name: string; slug: string }>;
    recipes: Array<{ title: string; slug: string }>;
    articles: Array<{ title: string; slug: string }>;
};

export type PublicUser = { id: number; email: string; name: string; role: Role };

export type FavoriteItem = { id: number; slug: string; name: string; address: string; coverImage: string | null };

export type ApiErrorBody = {
    error: string;
    details?: { formErrors: string[]; fieldErrors: Record<string, string[]> };
};
