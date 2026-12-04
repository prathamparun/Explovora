import type { Request, Response, NextFunction } from "express";
import type { AuthenticatedRequest } from "../../middleware/authenticate";
import {
  buildTripTravelMatrix,
  RoutingServiceError,
} from "./routing.service";

export async function getTripTravelMatrix(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const tripId = req.params.tripId;

    if (typeof tripId !== "string") {
    return res.status(400).json({
        success: false,
        message: "Invalid trip ID",
    });
    }
    const userId = (req as AuthenticatedRequest).userId;

    if (!userId) {
    return res.status(401).json({
        success: false,
        message: "Authentication required",
    });
}

    const matrix = await buildTripTravelMatrix(tripId, userId);

    return res.status(200).json({
      success: true,
      data: matrix,
    });
  } catch (error) {
    if (error instanceof RoutingServiceError) {
      return res.status(error.statusCode).json({
        success: false,
        message: error.message,
      });
    }

    return next(error);
  }
}