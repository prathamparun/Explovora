import { apiRequest } from "./api";
import type { PlanTripResponse } from "../types/itinerary";

interface PlanTripApiResponse {
  success: boolean;
  data: PlanTripResponse;
}

export async function planTrip(
  tripId: string,
): Promise<PlanTripResponse> {
  const response = await apiRequest<PlanTripApiResponse>(
    `/trips/${tripId}/plan`,
    {
      method: "POST",
    },
    true,
  );

  return response.data;
}
export async function fetchTripItineraries(
    tripId: string,
  ): Promise<PlanTripResponse> {
    const response = await apiRequest<{
      success: boolean;
      data: PlanTripResponse;
    }>(
      `/trips/${tripId}/itineraries`,
      {},
      true,
    );
  
    return response.data;
  }