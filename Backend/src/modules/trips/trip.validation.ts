import { z } from "zod";

const dateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must use YYYY-MM-DD format")
  .refine((value) => {
    const date = new Date(`${value}T00:00:00.000Z`);

    return (
      !Number.isNaN(date.getTime()) &&
      date.toISOString().slice(0, 10) === value
    );
  }, "Please provide a valid calendar date");

const timeSchema = z
  .string()
  .regex(
    /^([01]\d|2[0-3]):[0-5]\d$/,
    "Time must use 24-hour HH:mm format",
  );

export const createTripSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, "Trip name is required")
      .max(100, "Trip name must not exceed 100 characters"),

    startDate: dateSchema,

    endDate: dateSchema,

    startTime: timeSchema,

    endTime: timeSchema,

    transportationMode: z.enum([
      "WALKING",
      "TRANSIT",
      "DRIVING",
      "BICYCLING",
    ]),

    groupSize: z
      .number()
      .int("Group size must be a whole number")
      .min(1, "Group size must be at least 1")
      .max(50, "Group size must not exceed 50")
      .default(1),

    travelStyle: z
      .enum(["RELAXED", "BALANCED", "MAXIMUM_COVERAGE"])
      .optional(),
  })
  .strict()
  .refine(
    (data) => data.endDate >= data.startDate,
    {
      message: "End date must be on or after start date",
      path: ["endDate"],
    },
  )
  .refine(
    (data) => data.endTime > data.startTime,
    {
      message: "End time must be later than start time",
      path: ["endTime"],
    },
  );

export type CreateTripInput = z.infer<typeof createTripSchema>;

const updateTripBaseSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, "Trip name is required")
      .max(100, "Trip name must not exceed 100 characters"),

    startDate: dateSchema,
    endDate: dateSchema,
    startTime: timeSchema,
    endTime: timeSchema,

    transportationMode: z.enum([
      "WALKING",
      "TRANSIT",
      "DRIVING",
      "BICYCLING",
    ]),

    groupSize: z
      .number()
      .int("Group size must be a whole number")
      .min(1, "Group size must be at least 1")
      .max(50, "Group size must not exceed 50"),

    travelStyle: z.enum([
      "RELAXED",
      "BALANCED",
      "MAXIMUM_COVERAGE",
    ]),
  })
  .strict();

export const updateTripSchema = updateTripBaseSchema
  .partial()
  .refine(
    (data) => Object.keys(data).length > 0,
    {
      message: "At least one field must be provided",
    },
  );

export type UpdateTripInput = z.infer<typeof updateTripSchema>;