import { apiRequest } from "./api";
import type { Trip, CreateTripInput } from "../types/trip";

interface TripsResponse {
  success: boolean;
  data: {
    trips: Trip[];
  };
}

interface TripResponse {
  success: boolean;
  data: {
    trip: Trip;
  };
}

export async function fetchTrips(): Promise<Trip[]> {
  const response = await apiRequest<TripsResponse>(
    "/trips",
    {},
    true,
  );

  return response.data.trips;
}

export async function createTrip(
  input: CreateTripInput,
): Promise<Trip> {
  const response = await apiRequest<TripResponse>(
    "/trips",
    {
      method: "POST",
      body: JSON.stringify(input),
    },
    true,
  );

  return response.data.trip;
}

export async function deleteTrip(tripId: string): Promise<void> {
  await apiRequest(
    `/trips/${tripId}`,
    {
      method: "DELETE",
    },
    true,
  );
}

export async function fetchTrip(tripId: string): Promise<Trip> {
  const response = await apiRequest<TripResponse>(
    `/trips/${tripId}`,
    {},
    true,
  );

  return response.data.trip;
}