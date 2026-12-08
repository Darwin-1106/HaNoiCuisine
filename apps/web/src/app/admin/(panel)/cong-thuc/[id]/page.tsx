// Admin edit recipe page: loads the recipe and the dish picker, 404 for bad ids, sign-in when the session expired
import { notFound } from 'next/navigation';
import { AdminPageHeader } from '@/components/admin/layout-blocks';
import { adminMetadata } from '@/components/admin/metadata';
import { getAdminRecipe, orSignIn, parseAdminId } from '@/lib/api/admin';
import { getParam, type SearchParams } from '@/lib/search-params';
import { getDishOptions, withCurrentDish } from '../dish-options';
import { RecipeForm } from '../recipe-form';

export const dynamic = 'force-dynamic';

export const metadata = adminMetadata('Sửa công thức', 'Chỉnh sửa công thức, nguyên liệu và các bước.');

export default async function EditRecipePage({
    params,
    searchParams,
}: {
    params: Promise<{ id: string }>;
    searchParams: Promise<SearchParams>;
}) {
    const id = parseAdminId((await params).id);
    if (id === null) {
        notFound();
    }
    const created = getParam(await searchParams, 'da-tao') === '1';
    const path = `/admin/cong-thuc/${id}`;
    const [recipeResult, dishResult] = await Promise.all([getAdminRecipe(id), getDishOptions()]);
    const recipe = orSignIn(recipeResult, path);
    const dishes = withCurrentDish(orSignIn(dishResult, path), { id: recipe.dish.id, name: recipe.dish.name });

    return (
        <>
            <AdminPageHeader title={`Sửa công thức: ${recipe.title}`} description={`Món: ${recipe.dish.name}`} />
            <RecipeForm key={recipe.id} dishes={dishes} recipe={recipe} created={created} />
        </>
    );
}
