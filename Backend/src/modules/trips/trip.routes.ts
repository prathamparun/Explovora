import { Router } from "express";

import { authenticate } from "../../middleware/authenticate";
import {
  getTripItinerariesController,
} from "../itineraries/itinerary.controller";

import {
  createTripController,
  getUserTripsController,
  getTripByIdController,
  updateTripController,
  deleteTripController,
} from "./trip.controller";

import {
  addDestinationController,
  getTripDestinationsController,
  updateDestinationController,
  deleteDestinationController,
} from "../destinations/destination.controller";
import { planTripController } from "../optimization/optimization.controller";

const router = Router();

// Trip management
router.post("/", authenticate, createTripController);
router.get("/", authenticate, getUserTripsController);

router.get("/:tripId", authenticate, getTripByIdController);
router.patch("/:tripId", authenticate, updateTripController);
router.delete("/:tripId", authenticate, deleteTripController);

// Destination management
router.post(
  "/:tripId/destinations",
  authenticate,
  addDestinationController,
);

router.get(
  "/:tripId/destinations",
  authenticate,
  getTripDestinationsController,
);

router.patch(
  "/:tripId/destinations/:destinationId",
  authenticate,
  updateDestinationController,
);

router.delete(
  "/:tripId/destinations/:destinationId",
  authenticate,
  deleteDestinationController,
);
router.post(
  "/:tripId/plan",
  authenticate,
  planTripController,
);
router.get(
  "/:tripId/itineraries",
  authenticate,
  getTripItinerariesController,
);

export default router;