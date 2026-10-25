import { Router } from "express";
import { authenticate } from "../../middleware/authenticate";

import {
  createTripController,
  getUserTripsController,
  getTripByIdController,
  updateTripController,
  deleteTripController,
} from "./trip.controller";

const router = Router();

router.post("/", authenticate, createTripController);
router.get("/", authenticate, getUserTripsController);

router.get("/:tripId", authenticate, getTripByIdController);
router.patch("/:tripId", authenticate, updateTripController);
router.delete("/:tripId", authenticate, deleteTripController);

export default router;