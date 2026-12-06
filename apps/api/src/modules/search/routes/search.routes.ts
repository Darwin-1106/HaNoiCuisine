// Search routes: map /api/v1/search to the controller
import { Router } from 'express';
import { asyncHandler } from '../../../middlewares/async-handler.js';
import * as controller from '../controllers/search.controller.js';

export const searchRouter = Router();

searchRouter.get('/', asyncHandler(controller.search));
