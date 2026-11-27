import { z } from "zod";

export const addDestinationSchema = z
  .object({
    placeId: z
      .string()
      .trim()
      .min(1, "Google Place ID is required")
      .max(255, "Invalid Google Place ID"),

    priority: z
      .number()
      .int()
      .min(0)
      .max(10)
      .default(0),

    required: z.boolean().default(false),

    notes: z
      .string()
      .trim()
      .max(500)
      .nullable()
      .optional(),
  })
  .strict();

export type AddDestinationInput = z.infer<
  typeof addDestinationSchema
>;

export const updateDestinationSchema = z
  .object({
    priority: z
      .number()
      .int()
      .min(0)
      .max(10)
      .optional(),

    required: z.boolean().optional(),

    notes: z
      .string()
      .trim()
      .max(500)
      .nullable()
      .optional(),
  })
  .strict()
  .refine(
    (data) => Object.keys(data).length > 0,
    {
      message: "At least one field must be provided",
    },
  );

export type UpdateDestinationInput = z.infer<
  typeof updateDestinationSchema
>;