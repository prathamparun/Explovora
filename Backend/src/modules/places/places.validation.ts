import { z } from "zod";

export const autocompleteQuerySchema = z.object({
  q: z
    .string()
    .trim()
    .min(2, "Search query must contain at least 2 characters")
    .max(150, "Search query must not exceed 150 characters"),
}).strict();

export const placeIdSchema = z.object({
    placeId: z
      .string()
      .trim()
      .min(1, "Place ID is required")
      .max(255, "Invalid Place ID"),
  }).strict();