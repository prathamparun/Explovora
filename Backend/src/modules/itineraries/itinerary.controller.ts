import type { Response, NextFunction } from "express";
import type { AuthenticatedRequest } from "../../middleware/authenticate";

import {
  getItineraryById,
  getTripItineraries,
  selectItinerary,
  ItineraryServiceError,
} from "./itinerary.service";

import {
  refineItinerary,
  ItineraryRefinementError,
} from "./itinerary-refinement.service";

export async function getItineraryController(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) {
  try {
    const itineraryId = req.params.itineraryId;
    const userId = req.userId;

    if (typeof itineraryId !== "string" || !userId) {
      res.status(400).json({
        success: false,
        message: "Invalid itinerary ID or authentication",
      });
      return;
    }

    const itinerary = await getItineraryById(
      itineraryId,
      userId,
    );

    res.status(200).json({
      success: true,
      data: itinerary,
    });
  } catch (error) {
    if (error instanceof ItineraryServiceError) {
      res.status(error.statusCode).json({
        success: false,
        message: error.message,
      });
      return;
    }

    next(error);
  }
}

export async function selectItineraryController(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) {
  try {
    const itineraryId = req.params.itineraryId;
    const userId = req.userId;

    if (typeof itineraryId !== "string" || !userId) {
      res.status(400).json({
        success: false,
        message: "Invalid itinerary ID or authentication",
      });
      return;
    }

    const itinerary = await selectItinerary(
      itineraryId,
      userId,
    );

    res.status(200).json({
      success: true,
      message: "Itinerary selected successfully",
      data: itinerary,
    });
  } catch (error) {
    if (error instanceof ItineraryServiceError) {
      res.status(error.statusCode).json({
        success: false,
        message: error.message,
      });
      return;
    }

    next(error);
  }
}

export async function refineItineraryController(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) {
  try {
    const itineraryId = req.params.itineraryId;
    const userId = req.userId;
    const instruction = req.body?.instruction;

    if (
      typeof itineraryId !== "string" ||
      !userId ||
      typeof instruction !== "string"
    ) {
      res.status(400).json({
        success: false,
        message:
          "A valid itinerary ID and refinement instruction are required",
      });
      return;
    }

    const itinerary = await refineItinerary(
      itineraryId,
      userId,
      instruction,
    );

    res.status(201).json({
      success: true,
      message: "Itinerary refined successfully",
      data: itinerary,
    });
  } catch (error) {
    if (error instanceof ItineraryRefinementError) {
      res.status(error.statusCode).json({
        success: false,
        message: error.message,
      });
      return;
    }

    next(error);
  }
}

export async function getTripItinerariesController(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) {
  try {
    const tripIdParam = req.params.tripId;

    const tripId = Array.isArray(tripIdParam)
      ? tripIdParam[0]
      : tripIdParam;

    const userId = req.userId;

    if (!tripId || typeof tripId !== "string") {
      res.status(400).json({
        success: false,
        message: "Invalid trip ID",
      });
      return;
    }

    if (!userId) {
      res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
      return;
    }

    const itineraries = await getTripItineraries(
      tripId,
      userId,
    );

    res.status(200).json({
      success: true,
      data: {
        itineraries,
      },
    });
  } catch (error) {
    if (error instanceof ItineraryServiceError) {
      res.status(error.statusCode).json({
        success: false,
        message: error.message,
      });
      return;
    }

    next(error);
  }
}