import type {
    OptimizationInput,
  } from "./optimization.types";
  
  export class OptimizationError extends Error {
    constructor(
      message: string,
      public readonly statusCode: number,
    ) {
      super(message);
      this.name = "OptimizationError";
    }
  }
  
  export function validateOptimizationInput(
    input: OptimizationInput,
  ) {
    const { trip, destinations, matrix } = input;
  
    if (trip.transportationMode !== "DRIVING") {
      throw new OptimizationError(
        "Only driving transportation is supported",
        400,
      );
    }
  
    if (destinations.length < 2) {
      throw new OptimizationError(
        "At least two destinations are required",
        400,
      );
    }
  
    if (destinations.length > 25) {
      throw new OptimizationError(
        "A maximum of 25 destinations is supported",
        400,
      );
    }
  
    if (trip.endDate < trip.startDate) {
      throw new OptimizationError(
        "Invalid trip date range",
        400,
      );
    }
  
    if (trip.endTime <= trip.startTime) {
      throw new OptimizationError(
        "End time must be later than start time",
        400,
      );
    }
  
    if (
      !Number.isInteger(trip.groupSize) ||
      trip.groupSize < 1
    ) {
      throw new OptimizationError(
        "Invalid group size",
        400,
      );
    }
  
    const size = destinations.length;
  
    if (
      matrix.durations.length !== size ||
      matrix.distances.length !== size
    ) {
      throw new OptimizationError(
        "Travel matrix dimensions do not match destinations",
        400,
      );
    }
  
    for (let i = 0; i < size; i++) {
      if (
        matrix.durations[i].length !== size ||
        matrix.distances[i].length !== size
      ) {
        throw new OptimizationError(
          "Invalid travel matrix dimensions",
          400,
        );
      }
  
      for (let j = 0; j < size; j++) {
        const duration = matrix.durations[i][j];
        const distance = matrix.distances[i][j];
  
        if (
          duration !== null &&
          (!Number.isFinite(duration) || duration < 0)
        ) {
          throw new OptimizationError(
            "Invalid travel duration",
            400,
          );
        }
  
        if (
          distance !== null &&
          (!Number.isFinite(distance) || distance < 0)
        ) {
          throw new OptimizationError(
            "Invalid travel distance",
            400,
          );
        }
      }
    }
  
    const ids = destinations.map((destination) => destination.id);
  
    if (new Set(ids).size !== ids.length) {
      throw new OptimizationError(
        "Duplicate destinations are not allowed",
        400,
      );
    }
  }