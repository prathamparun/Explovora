export type TransportationMode =
  | "WALKING"
  | "TRANSIT"
  | "DRIVING"
  | "BICYCLING";

export type TravelStyle =
  | "RELAXED"
  | "BALANCED"
  | "MAXIMUM_COVERAGE";

export interface Trip {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  startTime: string;
  endTime: string;
  transportationMode: TransportationMode;
  groupSize: number;
  travelStyle: TravelStyle | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateTripInput {
  name: string;
  startDate: string;
  endDate: string;
  startTime: string;
  endTime: string;
  transportationMode: TransportationMode;
  groupSize: number;
  travelStyle?: TravelStyle;
}