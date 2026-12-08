// Server-side admin readers: forward the session cookie, never cache, null when the session is missing or expired
import 'server-only';
import { notFound, redirect } from 'next/navigation';
import type {
    AdminArticleDetail,
    AdminArticleListItem,
    AdminDishDetail,
    AdminDishListItem,
    AdminDistrict,
    AdminItineraryDetail,
    AdminItineraryListItem,
    AdminListQuery,
    AdminRecipeDetail,
    AdminRecipeSummary,
    AdminRestaurantDetail,
    AdminRestaurantListItem,
    AdminReviewListItem,
    AdminSearchQuery,
    AdminSeasonListItem,
    AdminStatus,
    AdminTagListItem,
    AdminUserListItem,
    Page,
} from './admin-types';
import { ApiError } from './errors';
import { apiGetAsUser, type QueryValue } from './server';

const MAX_ID = 2_147_483_647;
const MAX_PAGE = 10_000;
const MAX_LIMIT = 50;
const MAX_Q = 100;

export const ADMIN_SIGN_IN_PATH = '/admin/dang-nhap';

export function adminSignInPath(next: string): string {
    return `${ADMIN_SIGN_IN_PATH}?next=${encodeURIComponent(next)}`;
}

export function orSignIn<T>(value: T | null, currentPath: string): T {
    if (value === null) {
        redirect(adminSignInPath(currentPath));
    }
    return value;
}

export function parseAdminId(raw: string | string[] | undefined): number | null {
    const value = Array.isArray(raw) ? raw[0] : raw;
    if (!value || !/^[1-9][0-9]*$/.test(value)) {
        return null;
    }
    const id = Number(value);
    return id <= MAX_ID ? id : null;
}

function intInRange(value: number | undefined, min: number, max: number): number | undefined {
    return value !== undefined && Number.isInteger(value) && value >= min && value <= max ? value : undefined;
}

function listQuery(query: AdminListQuery): Record<string, QueryValue> {
    return { page: intInRange(query.page, 1, MAX_PAGE), limit: intInRange(query.limit, 1, MAX_LIMIT) };
}

function searchQuery(query: AdminSearchQuery): Record<string, QueryValue> {
    const q = query.q?.trim().slice(0, MAX_Q).trim();
    return { ...listQuery(query), q: q || undefined };
}

async function detail<T>(path: string, id: number, key: string): Promise<T | null> {
    if (intInRange(id, 1, MAX_ID) === undefined) {
        notFound();
    }
    try {
        const data = await apiGetAsUser<Record<string, T>>(`/admin/${path}/${id}`);
        return data ? data[key] : null;
    } catch (error) {
        if (error instanceof ApiError && (error.status === 404 || error.status === 400)) {
            notFound();
        }
        throw error;
    }
}

export function getAdminStatus(): Promise<AdminStatus | null> {
    return apiGetAsUser<AdminStatus>('/admin/status');
}

export async function getAdminDistricts(): Promise<AdminDistrict[] | null> {
    const data = await apiGetAsUser<{ items: AdminDistrict[] }>('/admin/districts');
    return data ? data.items : null;
}

export function getAdminRestaurants(query: AdminListQuery = {}): Promise<Page<AdminRestaurantListItem> | null> {
    return apiGetAsUser<Page<AdminRestaurantListItem>>('/admin/restaurants', listQuery(query));
}

export function getAdminRestaurant(id: number): Promise<AdminRestaurantDetail | null> {
    return detail<AdminRestaurantDetail>('restaurants', id, 'restaurant');
}

export function getAdminDishes(query: AdminSearchQuery = {}): Promise<Page<AdminDishListItem> | null> {
    return apiGetAsUser<Page<AdminDishListItem>>('/admin/dishes', searchQuery(query));
}

export function getAdminDish(id: number): Promise<AdminDishDetail | null> {
    return detail<AdminDishDetail>('dishes', id, 'dish');
}

export function getAdminRecipes(query: AdminSearchQuery = {}): Promise<Page<AdminRecipeSummary> | null> {
    return apiGetAsUser<Page<AdminRecipeSummary>>('/admin/recipes', searchQuery(query));
}

export function getAdminRecipe(id: number): Promise<AdminRecipeDetail | null> {
    return detail<AdminRecipeDetail>('recipes', id, 'recipe');
}

export function getAdminArticles(query: AdminListQuery = {}): Promise<Page<AdminArticleListItem> | null> {
    return apiGetAsUser<Page<AdminArticleListItem>>('/admin/articles', listQuery(query));
}

export function getAdminArticle(id: number): Promise<AdminArticleDetail | null> {
    return detail<AdminArticleDetail>('articles', id, 'article');
}

export function getAdminItineraries(query: AdminSearchQuery = {}): Promise<Page<AdminItineraryListItem> | null> {
    return apiGetAsUser<Page<AdminItineraryListItem>>('/admin/itineraries', searchQuery(query));
}

export function getAdminItinerary(id: number): Promise<AdminItineraryDetail | null> {
    return detail<AdminItineraryDetail>('itineraries', id, 'itinerary');
}

export function getAdminReviews(query: AdminListQuery = {}): Promise<Page<AdminReviewListItem> | null> {
    return apiGetAsUser<Page<AdminReviewListItem>>('/admin/reviews', listQuery(query));
}

export function getAdminTags(query: AdminSearchQuery = {}): Promise<Page<AdminTagListItem> | null> {
    return apiGetAsUser<Page<AdminTagListItem>>('/admin/tags', searchQuery(query));
}

export async function getAdminSeasons(): Promise<AdminSeasonListItem[] | null> {
    const data = await apiGetAsUser<{ items: AdminSeasonListItem[] }>('/admin/seasons');
    return data ? data.items : null;
}

export function getAdminUsers(query: AdminSearchQuery = {}): Promise<Page<AdminUserListItem> | null> {
    return apiGetAsUser<Page<AdminUserListItem>>('/admin/users', searchQuery(query));
}
