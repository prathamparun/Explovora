import type {
  CandidateItinerary,
  OptimizationInput,
  OptimizationStrategy,
  ScheduledStop,
  VisitDuration,
} from "./optimization.types";

import {
  formatTime,
  getTripDates,
  findVisitStartTime,
  isWithinDailySchedule,
  parseTime,
} from "./constraint.service";

export interface CandidateGenerationOverrides {
  maxStopsPerDay?: number;
  preferredDestinationIds?: string[];
}

interface GenerationOptions {
  maxStopsPerDay: number;
  priorityWeight: number;
  travelWeight: number;
}

function getOptions(
  strategy: OptimizationStrategy,
): GenerationOptions {
  switch (strategy) {
    case "RELAXED":
      return {
        maxStopsPerDay: 3,
        priorityWeight: 1,
        travelWeight: 2,
      };

    case "MAXIMUM_COVERAGE":
      return {
        maxStopsPerDay: 10,
        priorityWeight: 3,
        travelWeight: 0.5,
      };

    default:
      return {
        maxStopsPerDay: 5,
        priorityWeight: 2,
        travelWeight: 1,
      };
  }
}

export function generateCandidate(
  input: OptimizationInput,
  durations: VisitDuration[],
  strategy: OptimizationStrategy,
  overrides: CandidateGenerationOverrides = {},
): CandidateItinerary {
  const { trip, destinations, matrix } = input;
  const options = getOptions(strategy);

  if (
    overrides.maxStopsPerDay !== undefined &&
    (!Number.isInteger(overrides.maxStopsPerDay) ||
      overrides.maxStopsPerDay < 1 ||
      overrides.maxStopsPerDay > 10)
  ) {
    throw new Error("Maximum stops per day must be between 1 and 10");
  }

  const preferredIds = new Set(
    overrides.preferredDestinationIds ?? [],
  );

  const destinationIds = new Set(
    destinations.map((destination) => destination.id),
  );

  for (const id of preferredIds) {
    if (!destinationIds.has(id)) {
      throw new Error(`Unknown preferred destination: ${id}`);
    }
  }

  const durationMap = new Map(
    durations.map((item) => [
      item.destinationId,
      item.durationMinutes,
    ]),
  );

  if (
    destinations.some(
      (destination) =>
        !durationMap.has(destination.id) ||
        !Number.isInteger(durationMap.get(destination.id)) ||
        durationMap.get(destination.id)! < 15 ||
        durationMap.get(destination.id)! > 240,
    )
  ) {
    throw new Error(
      `Invalid or missing visit-duration estimates for ${strategy} strategy`,
    );
  }

  const indexMap = new Map(
    destinations.map((destination, index) => [
      destination.id,
      index,
    ]),
  );

  const maxStopsPerDay =
    overrides.maxStopsPerDay ?? options.maxStopsPerDay;

  const remaining = new Set(
    destinations.map((destination) => destination.id),
  );

  const days = getTripDates(trip.startDate, trip.endDate);
  const itineraryDays: CandidateItinerary["days"] = [];
  const visitedDestinationIds: string[] = [];

  const requiredDestinations = destinations.filter(
    (destination) => destination.required,
  );

  const dailyStart = parseTime(trip.startTime);

  for (const date of days) {
    const stops: ScheduledStop[] = [];

    let currentTime = dailyStart;
    let previousIndex: number | null = null;

    while (
      remaining.size > 0 &&
      stops.length < maxStopsPerDay
    ) {
      const candidates = destinations
        .filter((destination) => remaining.has(destination.id))
        .map((destination) => {
          const index = indexMap.get(destination.id)!;

          const travelSeconds =
            previousIndex === null
              ? 0
              : matrix.durations[previousIndex]?.[index];

          const travelDistance =
            previousIndex === null
              ? 0
              : matrix.distances[previousIndex]?.[index];

          if (
            travelSeconds === null ||
            travelSeconds === undefined ||
            travelDistance === null ||
            travelDistance === undefined ||
            !Number.isFinite(travelSeconds) ||
            !Number.isFinite(travelDistance)
          ) {
            return null;
          }

          const travelMinutes = Math.ceil(travelSeconds / 60);

          const visitDuration = durationMap.get(destination.id)!;

          const arrival = currentTime + travelMinutes;

          const visitStart = findVisitStartTime(
            destination,
            date,
            arrival,
            visitDuration,
          );

          if (visitStart === null) {
            return null;
          }

          const departure = visitStart + visitDuration;

          if (
            !isWithinDailySchedule(
              arrival,
              departure,
              trip.startTime,
              trip.endTime,
            )
          ) {
            return null;
          }

          const waitingDuration = visitStart - arrival;

          const preferenceBonus = preferredIds.has(destination.id)
            ? 1000
            : 0;

          const score =
            destination.priority * options.priorityWeight +
            preferenceBonus -
            travelMinutes * options.travelWeight -
            waitingDuration * 0.1;

          return {
            destination,
            index,
            arrival,
            visitStart,
            departure,
            waitingDuration,
            travelMinutes,
            travelDistance,
            visitDuration,
            score,
          };
        })
        .filter((candidate) => candidate !== null);

      const requiredRemaining = destinations.some(
        (destination) =>
          destination.required && remaining.has(destination.id),
      );

      const eligibleCandidates = requiredRemaining
        ? candidates.filter(
            (candidate) => candidate.destination.required,
          )
        : candidates;

      const selected = eligibleCandidates.sort(
        (a, b) => b.score - a.score,
      )[0];

      if (!selected) {
        break;
      }

      stops.push({
        destinationId: selected.destination.id,
        destinationName: selected.destination.name,
        arrivalTime: formatTime(selected.arrival),
        visitStartTime: formatTime(selected.visitStart),
        departureTime: formatTime(selected.departure),
        waitingDurationMinutes: selected.waitingDuration,
        visitDurationMinutes: selected.visitDuration,
        travelDurationFromPrevious: selected.travelMinutes,
        travelDistanceFromPrevious: selected.travelDistance,
      });

      remaining.delete(selected.destination.id);
      visitedDestinationIds.push(selected.destination.id);

      currentTime = selected.departure;
      previousIndex = selected.index;
    }

    itineraryDays.push({
      date: date.toISOString().slice(0, 10),
      stops,
    });
  }

  const unvisitedRequired = requiredDestinations.filter(
    (destination) => remaining.has(destination.id),
  );

  if (unvisitedRequired.length > 0) {
    throw new Error(
      `${strategy} strategy is infeasible. Required destinations could not be scheduled: ${unvisitedRequired
        .map((destination) => destination.name)
        .join(", ")}`,
    );
  }

  return {
    strategy,
    days: itineraryDays,
    score: visitedDestinationIds.reduce((total, id) => {
      const destination = destinations.find(
        (item) => item.id === id,
      );

      return total + (destination?.priority ?? 0);
    }, 0),
    visitedDestinationIds,
    unvisitedDestinationIds: [...remaining],
  };
}