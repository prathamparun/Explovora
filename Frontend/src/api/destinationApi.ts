import { apiRequest } from "./api";
import type { Destination, PlaceSuggestion } from "../types/destination";

interface SuggestionsResponse {
  success: boolean;
  data: {
    suggestions: PlaceSuggestion[];
  };
}

interface DestinationsResponse {
  success: boolean;
  data: {
    destinations: Destination[];
  };
}

interface DestinationResponse {
  success: boolean;
  data: {
    destination: Destination;
  };
}

export async function searchPlaces(
  query: string,
): Promise<PlaceSuggestion[]> {
  const response = await apiRequest<SuggestionsResponse>(
    `/places/autocomplete?q=${encodeURIComponent(query)}`,
  );

  return response.data.suggestions;
}

export async function fetchDestinations(
  tripId: string,
): Promise<Destination[]> {
  const response = await apiRequest<DestinationsResponse>(
    `/trips/${tripId}/destinations`,
    {},
    true,
  );

  return response.data.destinations;
}

export async function addDestination(
  tripId: string,
  placeId: string,
): Promise<Destination> {
  const response = await apiRequest<DestinationResponse>(
    `/trips/${tripId}/destinations`,
    {
      method: "POST",
      body: JSON.stringify({
        placeId,
        priority: 5,
        required: false,
      }),
    },
    true,
  );

  return response.data.destination;
}

export async function updateDestination(
  tripId: string,
  destinationId: string,
  input: {
    priority?: number;
    required?: boolean;
    notes?: string | null;
  },
): Promise<Destination> {
  const response = await apiRequest<DestinationResponse>(
    `/trips/${tripId}/destinations/${destinationId}`,
    {
      method: "PATCH",
      body: JSON.stringify(input),
    },
    true,
  );

  return response.data.destination;
}

export async function deleteDestination(
  tripId: string,
  destinationId: string,
): Promise<void> {
  await apiRequest(
    `/trips/${tripId}/destinations/${destinationId}`,
    {
      method: "DELETE",
    },
    true,
  );
}