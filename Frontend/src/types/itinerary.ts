export type OptimizationStrategy =
  | "BALANCED"
  | "RELAXED"
  | "MAXIMUM_COVERAGE";

export interface ItineraryStop {
  id: string;
  destinationId: string;
  sequence: number;
  arrivalTime: string;
  visitStartTime: string | null;
  departureTime: string;
  waitingDurationMinutes: number;
  visitDurationMinutes: number;
  travelDurationFromPrevious: number | null;
  travelDistanceFromPrevious: number | null;
  destination: {
    id: string;
    name: string;
    address: string;
    latitude: number;
    longitude: number;
  };
}

export interface ItineraryDay {
  id: string;
  date: string;
  startTime: string;
  endTime: string;
  stops: ItineraryStop[];
}

export interface Itinerary {
  id: string;
  tripId: string;
  strategy: OptimizationStrategy;
  score: number | null;
  status: string;
  aiContent: {
    summary?: string;
    highlights?: string[];
    tradeoffs?: string[];
    days?: Array<{
      date: string;
      description: string;
      stops: Array<{
        destinationId: string;
        description: string;
      }>;
    }>;
  } | null;
  days: ItineraryDay[];
}

export interface PlanTripResponse {
  tripId: string;
  itineraries: Itinerary[];
  failures: Array<{
    strategy: OptimizationStrategy;
    reason: string;
  }>;
}