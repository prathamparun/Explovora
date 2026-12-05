export type OptimizationStrategy =
  | "BALANCED"
  | "RELAXED"
  | "MAXIMUM_COVERAGE";

export interface OptimizationDestination {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  priority: number;
  required: boolean;
  openingHours: unknown;
}

export interface OptimizationTrip {
  id: string;
  startDate: Date;
  endDate: Date;
  startTime: string;
  endTime: string;
  transportationMode: string;
  groupSize: number;
  interests: string[];
}

export interface TravelMatrix {
  durations: (number | null)[][];
  distances: (number | null)[][];
}

export interface OptimizationInput {
  trip: OptimizationTrip;
  destinations: OptimizationDestination[];
  matrix: TravelMatrix;
}

export interface VisitDuration {
  destinationId: string;
  durationMinutes: number;
}

export interface ScheduledStop {
  destinationId: string;
  destinationName: string;
  arrivalTime: string;
  visitStartTime: string;
  departureTime: string;
  waitingDurationMinutes: number;
  visitDurationMinutes: number;
  travelDurationFromPrevious: number;
  travelDistanceFromPrevious: number;
}

export interface ItineraryDay {
  date: string;
  stops: ScheduledStop[];
}

export interface CandidateItinerary {
  strategy: OptimizationStrategy;
  days: ItineraryDay[];
  score: number;
  visitedDestinationIds: string[];
  unvisitedDestinationIds: string[];
}