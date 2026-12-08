// Shapes of every admin API request body and response under /api/v1/admin
import type { Difficulty, Page, Role, TimeSlot } from './types';

export type { Difficulty, Page, Role, TimeSlot };

export type AdminListQuery = { page?: number; limit?: number };
export type AdminSearchQuery = AdminListQuery & { q?: string };

export type AdminStatus = { status: 'ok' };

export type AdminDistrict = { id: number; name: string; slug: string };
export type AdminDistrictList = { items: AdminDistrict[] };

export type AdminRestaurantListItem = {
    id: number;
    name: string;
    slug: string;
    address: string;
    districtId: number;
    published: boolean;
};

export type AdminRestaurant = {
    id: number;
    name: string;
    slug: string;
    address: string;
    districtId: number;
    openHours: string | null;
    phone: string | null;
    description: string | null;
    priceMin: number | null;
    priceMax: number | null;
    published: boolean;
};

export type AdminRestaurantDishLink = {
    signature: boolean;
    dish: { id: number; name: string; slug: string };
};

export type AdminRestaurantDetail = AdminRestaurant & { dishes: AdminRestaurantDishLink[] };

export type AdminRestaurantCreateBody = {
    name: string;
    slug: string;
    address: string;
    districtId: number;
    openHours?: string | null;
    phone?: string | null;
    description?: string | null;
    priceMin?: number | null;
    priceMax?: number | null;
};

export type AdminRestaurantUpdateBody = Partial<AdminRestaurantCreateBody>;
export type AdminRestaurantVisibilityBody = { published: boolean };
export type AdminRestaurantDishBody = { signature: boolean };

export type AdminRestaurantResponse = { restaurant: AdminRestaurant };
export type AdminRestaurantDetailResponse = { restaurant: AdminRestaurantDetail };
export type AdminRestaurantVisibilityResponse = { restaurant: { id: number; published: boolean } };
export type AdminRestaurantDishResponse = {
    restaurantDish: { restaurantId: number; dishId: number; signature: boolean };
};
export type AdminRestaurantTagResponse = { restaurantTag: { restaurantId: number; tagId: number } };

export type AdminDishListItem = { id: number; name: string; slug: string; image: string | null };

export type AdminDish = {
    id: number;
    name: string;
    slug: string;
    description: string | null;
    originStory: string | null;
    image: string | null;
};

export type AdminDishSeasonLink = {
    bestMonths: string | null;
    season: { id: number; name: string; slug: string };
};

export type AdminDishDetail = AdminDish & { seasons: AdminDishSeasonLink[]; restaurantCount: number };

export type AdminDishCreateBody = {
    name: string;
    slug: string;
    description?: string | null;
    originStory?: string | null;
};

export type AdminDishUpdateBody = Partial<AdminDishCreateBody>;
export type AdminDishSeasonBody = { bestMonths: string | null };

export type AdminDishResponse = { dish: AdminDish };
export type AdminDishDetailResponse = { dish: AdminDishDetail };
export type AdminDishSeasonResponse = { dishSeason: { dishId: number; seasonId: number; bestMonths: string | null } };
export type AdminDishTagResponse = { dishTag: { dishId: number; tagId: number } };

export type AdminRecipeSummary = {
    id: number;
    title: string;
    slug: string;
    servings: number;
    cookMinutes: number | null;
    difficulty: Difficulty;
    image: string | null;
    dish: { id: number; name: string; slug: string };
};

export type AdminIngredient = { id: number; name: string; quantity: string | null; unit: string | null };

export type AdminRecipeDetail = AdminRecipeSummary & { steps: unknown; ingredients: AdminIngredient[] };

export type AdminIngredientInput = { name: string; quantity?: string | null; unit?: string | null };

export type AdminRecipeCreateBody = {
    dishId: number;
    title: string;
    slug: string;
    servings?: number;
    cookMinutes?: number | null;
    difficulty?: Difficulty;
    steps: string[];
    ingredients?: AdminIngredientInput[];
};

export type AdminRecipeUpdateBody = Partial<AdminRecipeCreateBody>;
export type AdminRecipeResponse = { recipe: AdminRecipeDetail };

export type AdminArticleListItem = {
    id: number;
    title: string;
    slug: string;
    publishedAt: string | null;
    createdAt: string;
};

export type AdminArticleDetail = {
    id: number;
    title: string;
    slug: string;
    summary: string | null;
    contentMd: string;
    coverImage: string | null;
    authorId: number | null;
    publishedAt: string | null;
    createdAt: string;
};

export type AdminArticleCreateBody = {
    title: string;
    slug: string;
    summary?: string | null;
    coverImage?: string | null;
    contentMd: string;
};

export type AdminArticleUpdateBody = Partial<AdminArticleCreateBody>;
export type AdminArticlePublicationBody = { published: boolean };
export type AdminArticleResponse = { article: AdminArticleDetail };

export type AdminItineraryListItem = { id: number; title: string; slug: string; stopCount: number };

export type AdminItineraryStop = {
    id: number;
    orderNo: number;
    timeSlot: TimeSlot;
    startTime: string | null;
    note: string | null;
    restaurant: { id: number; name: string; slug: string; published: boolean } | null;
    dish: { id: number; name: string; slug: string } | null;
};

export type AdminItineraryDetail = {
    id: number;
    title: string;
    slug: string;
    description: string | null;
    stops: AdminItineraryStop[];
};

export type AdminStopInput = {
    timeSlot: TimeSlot;
    startTime?: string | null;
    restaurantId?: number | null;
    dishId?: number | null;
    note?: string | null;
};

export type AdminItineraryCreateBody = {
    title: string;
    slug: string;
    description?: string | null;
    stops?: AdminStopInput[];
};

export type AdminItineraryUpdateBody = Partial<AdminItineraryCreateBody>;
export type AdminItineraryResponse = { itinerary: AdminItineraryDetail };

export type AdminReviewListItem = {
    id: number;
    rating: number;
    comment: string | null;
    createdAt: string;
    restaurant: { id: number; name: string; slug: string };
    user: { name: string };
};

export type AdminTagListItem = {
    id: number;
    name: string;
    slug: string;
    dishCount: number;
    restaurantCount: number;
};

export type AdminTag = { id: number; name: string; slug: string };
export type AdminTagCreateBody = { name: string; slug: string };
export type AdminTagUpdateBody = Partial<AdminTagCreateBody>;
export type AdminTagResponse = { tag: AdminTag };

export type AdminSeasonListItem = { id: number; name: string; slug: string; dishCount: number };
export type AdminSeasonList = { items: AdminSeasonListItem[] };
export type AdminSeason = { id: number; name: string; slug: string };
export type AdminSeasonCreateBody = { name: string; slug: string };
export type AdminSeasonUpdateBody = Partial<AdminSeasonCreateBody>;
export type AdminSeasonResponse = { season: AdminSeason };

export type AdminUserListItem = {
    id: number;
    name: string;
    role: Role;
    createdAt: string;
    reviewCount: number;
    favoriteCount: number;
};
