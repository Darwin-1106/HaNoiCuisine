// Typed server-side readers for the public API endpoints (lists, slug details, lookups and search)
import 'server-only';
import { apiGet, apiGetOrNull } from './server';
import type {
    ArticleDetail,
    ArticleSummary,
    DishDetail,
    DishSummary,
    District,
    ItineraryDetail,
    ItinerarySummary,
    Page,
    RecipeDetail,
    RecipeSummary,
    RestaurantDetail,
    RestaurantListItem,
    SearchResults,
    SeasonDetail,
    SeasonListItem,
    Tag,
} from './types';

export type Paging = { page?: number; limit?: number };

export type RestaurantFilters = Paging & { district?: string; dish?: string; q?: string; maxPrice?: number };
export type DishFilters = Paging & { season?: string; tag?: string; q?: string };
export type RecipeFilters = Paging & { dish?: string; difficulty?: 'easy' | 'medium' | 'hard' };
export type ArticleFilters = Paging & { q?: string };

export const listRestaurants = (filters: RestaurantFilters = {}) =>
    apiGet<Page<RestaurantListItem>>('/restaurants', filters);
export const getRestaurant = (slug: string) =>
    apiGetOrNull<RestaurantDetail>(`/restaurants/${encodeURIComponent(slug)}`);

export const listDishes = (filters: DishFilters = {}) => apiGet<Page<DishSummary>>('/dishes', filters);
export const getDish = (slug: string) => apiGetOrNull<DishDetail>(`/dishes/${encodeURIComponent(slug)}`);

export const listSeasons = () => apiGet<SeasonListItem[]>('/seasons');
export const getSeason = (slug: string) => apiGetOrNull<SeasonDetail>(`/seasons/${encodeURIComponent(slug)}`);

export const listRecipes = (filters: RecipeFilters = {}) => apiGet<Page<RecipeSummary>>('/recipes', filters);
export const getRecipe = (slug: string) => apiGetOrNull<RecipeDetail>(`/recipes/${encodeURIComponent(slug)}`);

export const listArticles = (filters: ArticleFilters = {}) => apiGet<Page<ArticleSummary>>('/articles', filters);
export const getArticle = (slug: string) => apiGetOrNull<ArticleDetail>(`/articles/${encodeURIComponent(slug)}`);

export const listItineraries = (paging: Paging = {}) => apiGet<Page<ItinerarySummary>>('/itineraries', paging);
export const getItinerary = (slug: string) => apiGetOrNull<ItineraryDetail>(`/itineraries/${encodeURIComponent(slug)}`);

export const listDistricts = async () => (await apiGet<{ items: District[] }>('/districts')).items;
export const listTags = async () => (await apiGet<{ items: Tag[] }>('/tags')).items;

export const search = (q: string) => apiGet<SearchResults>('/search', { q });
