import type {
    Response,
    NextFunction,
  } from "express";
  
  import type { AuthenticatedRequest } from "../../middleware/authenticate";
  
  import {
    planTrip,
    OptimizationServiceError,
  } from "./optimization.service";
  
  import { RoutingServiceError } from "../routing/routing.service";
  
  export async function planTripController(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const tripId = req.params.tripId;
      const userId = req.userId;
  
      if (typeof tripId !== "string" || !userId) {
        res.status(400).json({
          success: false,
          message: "Invalid trip ID or authentication",
        });
        return;
      }
  
      const result = await planTrip(tripId, userId);
  
      res.status(201).json({
        success: true,
        data: result,
      });
    } catch (error) {
      if (
        error instanceof OptimizationServiceError ||
        error instanceof RoutingServiceError
      ) {
        res.status(error.statusCode).json({
          success: false,
          message: error.message,
        });
        return;
      }
  
      next(error);
    }
  }