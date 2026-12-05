// Lookup routes: map /api/v1/districts and /api/v1/tags to controller functions
import { Router } from 'express';
import { asyncHandler } from '../../../middlewares/async-handler.js';
import * as controller from '../controllers/lookup.controller.js';

export const lookupRouter = Router();

lookupRouter.get('/districts', asyncHandler(controller.districts));
lookupRouter.get('/tags', asyncHandler(controller.tags));
