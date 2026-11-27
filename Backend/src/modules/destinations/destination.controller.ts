import type {
    Response,
    NextFunction,
  } from "express";
  
  import { ZodError } from "zod";
  
  import type {
    AuthenticatedRequest,
  } from "../../middleware/authenticate";
  
  import {
    addDestination,
    getTripDestinations,
    updateDestination,
    deleteDestination,
    DestinationServiceError,
  } from "./destination.service";
  
  import {
    addDestinationSchema,
    updateDestinationSchema,
  } from "./destination.validation";
  

  export async function addDestinationController(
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
  
      if (
        typeof tripId !== "string" ||
        !tripId
      ) {
        res.status(400).json({
          success: false,
          message: "Trip ID is required",
        });
        return;
      }
  
      const input = addDestinationSchema.parse(req.body);
  
      const destination = await addDestination(
        tripId,
        req.userId,
        input,
      );
  
      res.status(201).json({
        success: true,
        data: {
          destination,
        },
      });
    } catch (error) {
      if (error instanceof ZodError) {
        res.status(400).json({
          success: false,
          message: "Invalid destination data",
          errors: error.issues.map((issue) => ({
            field: issue.path.join("."),
            message: issue.message,
          })),
        });
        return;
      }
  
      if (error instanceof DestinationServiceError) {
        res.status(error.statusCode).json({
          success: false,
          message: error.message,
        });
        return;
      }
  
      next(error);
    }
  }
  

  
  export async function getTripDestinationsController(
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
  
      if (
        typeof tripId !== "string" ||
        !tripId
      ) {
        res.status(400).json({
          success: false,
          message: "Trip ID is required",
        });
        return;
      }
  
      const destinations = await getTripDestinations(
        tripId,
        req.userId,
      );
  
      res.status(200).json({
        success: true,
        data: {
          destinations,
        },
      });
    } catch (error) {
      if (error instanceof DestinationServiceError) {
        res.status(error.statusCode).json({
          success: false,
          message: error.message,
        });
        return;
      }
  
      next(error);
    }
  }

  
  export async function updateDestinationController(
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
      const destinationId = req.params.destinationId;
  
      if (
        typeof tripId !== "string" ||
        !tripId ||
        typeof destinationId !== "string" ||
        !destinationId
      ) {
        res.status(400).json({
          success: false,
          message: "Trip ID and destination ID are required",
        });
        return;
      }
  
      const input = updateDestinationSchema.parse(req.body);
  
      const destination = await updateDestination(
        tripId,
        req.userId,
        destinationId,
        input,
      );
  
      res.status(200).json({
        success: true,
        data: {
          destination,
        },
      });
    } catch (error) {
      if (error instanceof ZodError) {
        res.status(400).json({
          success: false,
          message: "Invalid destination data",
          errors: error.issues.map((issue) => ({
            field: issue.path.join("."),
            message: issue.message,
          })),
        });
        return;
      }
  
      if (error instanceof DestinationServiceError) {
        res.status(error.statusCode).json({
          success: false,
          message: error.message,
        });
        return;
      }
  
      next(error);
    }
  }

  export async function deleteDestinationController(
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
      const destinationId = req.params.destinationId;
  
      if (
        typeof tripId !== "string" ||
        !tripId ||
        typeof destinationId !== "string" ||
        !destinationId
      ) {
        res.status(400).json({
          success: false,
          message: "Trip ID and destination ID are required",
        });
        return;
      }
  
      await deleteDestination(
        tripId,
        req.userId,
        destinationId,
      );
  
      res.status(200).json({
        success: true,
        message: "Destination removed successfully",
      });
    } catch (error) {
      if (error instanceof DestinationServiceError) {
        res.status(error.statusCode).json({
          success: false,
          message: error.message,
        });
        return;
      }
  
      next(error);
    }
  }