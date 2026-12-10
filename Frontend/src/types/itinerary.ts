export type OptimizationStrategy =
  | "BALANCED"
  | "RELAXED"
  | "MAXIMUM_COVERAGE";

export interface DestinationResearch {
  destinationId: string;
  destinationName: string;
  description: string;
  famousFor: string[];
  highlights: string[];
  mustDoActivities: string[];
  practicalTips: string[];
  estimatedDurations: Record<OptimizationStrategy, number>;
}

export interface LegacyDestinationResearch {
  destinationId: string;
  description: string;
  highlights: string[];
  mustDoActivities: string[];
  practicalTips: string[];
  estimatedVisitDurationMinutes: number;
}

export type DestinationResearchEntry =
  | DestinationResearch
  | LegacyDestinationResearch;

export interface FeasibilityIssue {
  destinationId: string;
  issue: string;
  suggestedDurationMinutes: number | null;
}

export interface FeasibilityReview {
  status: "FEASIBLE" | "NEEDS_ATTENTION" | "UNVERIFIED";
  summary: string;
  issues: FeasibilityIssue[];
}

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
    feasibility?: FeasibilityReview;
    destinationResearch?: DestinationResearchEntry[];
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