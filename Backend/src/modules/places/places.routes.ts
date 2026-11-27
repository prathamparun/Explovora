import { Router } from "express";

import {
  autocompletePlacesController,
  getPlaceDetailsController,
} from "./places.controller";

const router = Router();

router.get("/autocomplete", autocompletePlacesController);
router.get("/:placeId", getPlaceDetailsController);

export default router;