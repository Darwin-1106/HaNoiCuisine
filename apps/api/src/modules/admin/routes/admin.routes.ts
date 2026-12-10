// Protect all admin endpoints with session and role checks
import { Router } from 'express';
import { asyncHandler } from '../../../middlewares/async-handler.js';
import { requireAdmin } from '../../../middlewares/require-admin.js';
import { requireAuth } from '../../../middlewares/require-auth.js';
import * as restaurantController from '../controllers/admin-restaurant.controller.js';
import * as districtController from '../controllers/admin-district.controller.js';
import * as articleController from '../controllers/admin-article.controller.js';
import * as reviewController from '../controllers/admin-review.controller.js';
import * as dishController from '../controllers/admin-dish.controller.js';
import * as recipeController from '../controllers/admin-recipe.controller.js';
import * as itineraryController from '../controllers/admin-itinerary.controller.js';
import * as tagController from '../controllers/admin-tag.controller.js';
import * as seasonController from '../controllers/admin-season.controller.js';
import * as userController from '../controllers/admin-user.controller.js';

export const adminRouter = Router();

adminRouter.use(asyncHandler(requireAuth), requireAdmin);

adminRouter.get('/status', (_req, res) => {
    res.json({ status: 'ok' });
});

adminRouter.get('/restaurants', asyncHandler(restaurantController.list));
adminRouter.get('/restaurants/:id', asyncHandler(restaurantController.detail));
adminRouter.patch('/restaurants/:id/visibility', asyncHandler(restaurantController.updateVisibility));
adminRouter.post('/restaurants', asyncHandler(restaurantController.create));
adminRouter.patch('/restaurants/:id', asyncHandler(restaurantController.update));
adminRouter.get('/districts', asyncHandler(districtController.list));
adminRouter.put('/restaurants/:id/dishes/:dishId', asyncHandler(restaurantController.saveDish));
adminRouter.delete('/restaurants/:id/dishes/:dishId', asyncHandler(restaurantController.removeDish));
adminRouter.put('/restaurants/:id/tags/:tagId', asyncHandler(restaurantController.saveTag));
adminRouter.delete('/restaurants/:id/tags/:tagId', asyncHandler(restaurantController.removeTag));
adminRouter.get('/articles', asyncHandler(articleController.list));
adminRouter.get('/articles/:id', asyncHandler(articleController.detail));
adminRouter.post('/articles', asyncHandler(articleController.create));
adminRouter.patch('/articles/:id', asyncHandler(articleController.update));
adminRouter.delete('/articles/:id', asyncHandler(articleController.remove));

adminRouter.patch('/articles/:id/publication', asyncHandler(articleController.updatePublication));
adminRouter.get('/reviews', asyncHandler(reviewController.list));
adminRouter.delete('/reviews/:id', asyncHandler(reviewController.remove));
adminRouter.get('/dishes', asyncHandler(dishController.list));
adminRouter.get('/dishes/:id', asyncHandler(dishController.detail));
adminRouter.post('/dishes', asyncHandler(dishController.create));
adminRouter.patch('/dishes/:id', asyncHandler(dishController.update));
adminRouter.delete('/dishes/:id', asyncHandler(dishController.remove));
adminRouter.put('/dishes/:id/seasons/:seasonId', asyncHandler(dishController.saveSeason));
adminRouter.delete('/dishes/:id/seasons/:seasonId', asyncHandler(dishController.removeSeason));
adminRouter.put('/dishes/:id/tags/:tagId', asyncHandler(dishController.saveTag));
adminRouter.delete('/dishes/:id/tags/:tagId', asyncHandler(dishController.removeTag));
adminRouter.get('/recipes', asyncHandler(recipeController.list));
adminRouter.get('/recipes/:id', asyncHandler(recipeController.detail));
adminRouter.post('/recipes', asyncHandler(recipeController.create));
adminRouter.patch('/recipes/:id', asyncHandler(recipeController.update));
adminRouter.delete('/recipes/:id', asyncHandler(recipeController.remove));
adminRouter.get('/itineraries', asyncHandler(itineraryController.list));
adminRouter.get('/itineraries/:id', asyncHandler(itineraryController.detail));
adminRouter.post('/itineraries', asyncHandler(itineraryController.create));
adminRouter.patch('/itineraries/:id', asyncHandler(itineraryController.update));
adminRouter.delete('/itineraries/:id', asyncHandler(itineraryController.remove));
adminRouter.get('/tags', asyncHandler(tagController.list));
adminRouter.post('/tags', asyncHandler(tagController.create));
adminRouter.patch('/tags/:id', asyncHandler(tagController.update));
adminRouter.get('/seasons', asyncHandler(seasonController.list));
adminRouter.post('/seasons', asyncHandler(seasonController.create));
adminRouter.patch('/seasons/:id', asyncHandler(seasonController.update));
adminRouter.get('/users', asyncHandler(userController.list));
