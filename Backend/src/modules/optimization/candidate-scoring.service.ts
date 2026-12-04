import type {
    CandidateItinerary,
    OptimizationDestination,
    OptimizationStrategy,
  } from "./optimization.types";
  
  export function scoreCandidate(
    candidate: CandidateItinerary,
    destinations: OptimizationDestination[],
    strategy: OptimizationStrategy,
  ): number {
    const destinationMap = new Map(
      destinations.map((destination) => [
        destination.id,
        destination,
      ]),
    );
  
    const totalPriority = destinations.reduce(
      (total, destination) =>
        total + destination.priority,
      0,
    );
  
    const achievedPriority =
      candidate.visitedDestinationIds.reduce(
        (total, id) =>
          total +
          (destinationMap.get(id)?.priority ?? 0),
        0,
      );
  
    const requiredVisited =
      candidate.visitedDestinationIds.filter(
        (id) => destinationMap.get(id)?.required,
      ).length;
  
    const requiredTotal = destinations.filter(
      (destination) => destination.required,
    ).length;
  
    const priorityScore =
      totalPriority > 0
        ? (achievedPriority / totalPriority) * 60
        : 0;
  
    const requiredScore =
      requiredTotal > 0
        ? (requiredVisited / requiredTotal) * 30
        : 30;
  
    const coverageScore =
      (candidate.visitedDestinationIds.length /
        destinations.length) *
      10;
  
    let score =
      priorityScore +
      requiredScore +
      coverageScore;
  
    if (strategy === "RELAXED") {
      const stopCount = candidate.visitedDestinationIds.length;
  
      if (stopCount > 0) {
        score -= Math.max(0, stopCount - 3) * 2;
      }
    }
  
    return Math.round(score * 100) / 100;
  }