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
    isOpenDuringVisit,
    isWithinDailySchedule,
  } from "./constraint.service";
  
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
  ): CandidateItinerary {
    const { trip, destinations, matrix } = input;
    const options = getOptions(strategy);
  
    const remaining = new Set(
      destinations.map((destination) => destination.id),
    );
  
    const durationMap = new Map(
      durations.map((item) => [
        item.destinationId,
        item.durationMinutes,
      ]),
    );
  
    const indexMap = new Map(
      destinations.map((destination, index) => [
        destination.id,
        index,
      ]),
    );
  
    const days = getTripDates(trip.startDate, trip.endDate);
    const itineraryDays: CandidateItinerary["days"] = [];
    const visitedDestinationIds: string[] = [];
  
    const requiredDestinations = destinations.filter(
      (destination) => destination.required,
    );
  
    for (const date of days) {
      const stops: ScheduledStop[] = [];
  
      let currentTime =
        Number(trip.startTime.slice(0, 2)) * 60 +
        Number(trip.startTime.slice(3, 5));
  
      let previousIndex: number | null = null;
  
      while (
        remaining.size > 0 &&
        stops.length < options.maxStopsPerDay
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
              travelDistance === undefined
            ) {
              return null;
            }
  
            const travelMinutes = Math.ceil(travelSeconds / 60);
  
            const visitDuration =
              durationMap.get(destination.id) ?? 60;
  
            const arrival = currentTime + travelMinutes;
            const departure = arrival + visitDuration;
  
            if (
              !isWithinDailySchedule(
                arrival,
                departure,
                trip.startTime,
                trip.endTime,
              ) ||
              !isOpenDuringVisit(
                destination,
                date,
                arrival,
                departure,
              )
            ) {
              return null;
            }
  
            const score =
              destination.priority * options.priorityWeight -
              travelMinutes * options.travelWeight;
  
            return {
              destination,
              index,
              arrival,
              departure,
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
          ? candidates.filter((candidate) => candidate.destination.required)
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
          departureTime: formatTime(selected.departure),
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