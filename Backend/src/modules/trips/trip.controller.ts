import type { Response, NextFunction } from "express";
import { ZodError } from "zod";

import type { AuthenticatedRequest } from "../../middleware/authenticate";

import {
  createTrip,
  getUserTrips,
  getTripById,
  updateTrip,
  deleteTrip,
  TripServiceError,
} from "./trip.service";

import {
  createTripSchema,
  updateTripSchema,
} from "./trip.validation";

export async function createTripController(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) {
  try {
    if (!req.userId) {
      res.status(401).json({
        success: false,
        message: "Authentication required",
      });
      return;
    }

    const input = createTripSchema.parse(req.body);
    const trip = await createTrip(req.userId, input);

    res.status(201).json({
      success: true,
      data: { trip },
    });
  } catch (error) {
    if (error instanceof ZodError) {
      res.status(400).json({
        success: false,
        message: "Invalid request data",
        errors: error.issues.map((issue) => ({
          field: issue.path.join("."),
          message: issue.message,
        })),
      });
      return;
    }

    next(error);
  }
}

export async function getUserTripsController(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) {
  try {
    if (!req.userId) {
      res.status(401).json({
        success: false,
        message: "Authentication required",
      });
      return;
    }

    const trips = await getUserTrips(req.userId);

    res.status(200).json({
      success: true,
      data: { trips },
    });
  } catch (error) {
    next(error);
  }
}

export async function getTripByIdController(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) {
  try {
    if (!req.userId) {
      res.status(401).json({
        success: false,
        message: "Authentication required",
      });
      return;
    }

    const tripId = req.params.tripId;

    if (typeof tripId !== "string" || tripId.length === 0) {
      res.status(400).json({
        success: false,
        message: "Trip ID is required",
      });
      return;
    }

    const trip = await getTripById(tripId, req.userId);

    if (!trip) {
      res.status(404).json({
        success: false,
        message: "Trip not found",
      });
      return;
    }

    res.status(200).json({
      success: true,
      data: { trip },
    });
  } catch (error) {
    next(error);
  }
}

export async function updateTripController(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) {
  try {
    if (!req.userId) {
      res.status(401).json({
        success: false,
        message: "Authentication required",
      });
      return;
    }

    const tripId = req.params.tripId;

    if (typeof tripId !== "string" || tripId.length === 0) {
      res.status(400).json({
        success: false,
        message: "Trip ID is required",
      });
      return;
    }

    const input = updateTripSchema.parse(req.body);

    const trip = await updateTrip(
      tripId,
      req.userId,
      input,
    );

    if (!trip) {
      res.status(404).json({
        success: false,
        message: "Trip not found",
      });
      return;
    }

    res.status(200).json({
      success: true,
      data: { trip },
    });
  } catch (error) {
    if (error instanceof ZodError) {
      res.status(400).json({
        success: false,
        message: "Invalid request data",
        errors: error.issues.map((issue) => ({
          field: issue.path.join("."),
          message: issue.message,
        })),
      });
      return;
    }

    if (error instanceof TripServiceError) {
      res.status(error.statusCode).json({
        success: false,
        message: error.message,
      });
      return;
    }

    next(error);
  }
}

export async function deleteTripController(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) {
  try {
    if (!req.userId) {
      res.status(401).json({
        success: false,
        message: "Authentication required",
      });
      return;
    }

    const tripId = req.params.tripId;

    if (typeof tripId !== "string" || tripId.length === 0) {
      res.status(400).json({
        success: false,
        message: "Trip ID is required",
      });
      return;
    }

    const deleted = await deleteTrip(
      tripId,
      req.userId,
    );

    if (!deleted) {
      res.status(404).json({
        success: false,
        message: "Trip not found",
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Trip deleted successfully",
    });
  } catch (error) {
    next(error);
  }
}