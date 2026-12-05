import { Router } from "express";
import { authenticate } from "../../middleware/authenticate";

import {
  getItineraryController,
  selectItineraryController,
  refineItineraryController,
} from "./itinerary.controller";

const router = Router();

router.get("/:itineraryId", authenticate, getItineraryController);

router.post(
  "/:itineraryId/select",
  authenticate,
  selectItineraryController,
);

router.post(
  "/:itineraryId/refine",
  authenticate,
  refineItineraryController,
);

export default router;