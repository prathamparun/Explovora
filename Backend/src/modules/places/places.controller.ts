import type { Request, Response, NextFunction } from "express";
import { ZodError } from "zod";

import { autocompleteQuerySchema } from "./places.validation";
import { autocompletePlaces } from "../../integrations/google-maps/google-places.service";
import { getPlaceDetails,GooglePlacesError } from "../../integrations/google-maps/google-places.service";
import { placeIdSchema } from "./places.validation";


export async function autocompletePlacesController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const { q } = autocompleteQuerySchema.parse(req.query);

    const suggestions = await autocompletePlaces(q);

    res.status(200).json({
      success: true,
      data: {
        suggestions,
      },
    });
  } catch (error) {
    if (error instanceof ZodError) {
      res.status(400).json({
        success: false,
        message: "Invalid search query",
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

export async function getPlaceDetailsController(
    req: Request,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const { placeId } = placeIdSchema.parse(req.params);
  
      const place = await getPlaceDetails(placeId);
  
      res.status(200).json({
        success: true,
        data: { place },
      });
    } catch (error) {
      if (error instanceof ZodError) {
        res.status(400).json({
          success: false,
          message: "Invalid place ID",
          errors: error.issues.map((issue) => ({
            field: issue.path.join("."),
            message: issue.message,
          })),
        });
        return;
      }
  
      if (error instanceof GooglePlacesError) {
        res.status(error.statusCode).json({
          success: false,
          message: error.message,
        });
        return;
      }
  
      next(error);
    }
  }