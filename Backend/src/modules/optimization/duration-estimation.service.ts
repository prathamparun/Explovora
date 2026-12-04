import type {
    OptimizationDestination,
    VisitDuration,
  } from "./optimization.types";
  
  const DEFAULT_VISIT_DURATION = 60;
  
  export function estimateVisitDuration(
    destination: OptimizationDestination,
  ): VisitDuration {
    const name = destination.name.toLowerCase();
  
    let duration = DEFAULT_VISIT_DURATION;
  
    if (
      name.includes("museum") ||
      name.includes("national park") ||
      name.includes("zoo")
    ) {
      duration = 120;
    } else if (
      name.includes("fort") ||
      name.includes("palace") ||
      name.includes("monument")
    ) {
      duration = 75;
    } else if (
      name.includes("temple") ||
      name.includes("church") ||
      name.includes("mosque")
    ) {
      duration = 45;
    }
  
    return {
      destinationId: destination.id,
      durationMinutes: duration,
    };
  }
  
  export function estimateVisitDurations(
    destinations: OptimizationDestination[],
  ): VisitDuration[] {
    return destinations.map(estimateVisitDuration);
  }