const GOOGLE_PLACES_AUTOCOMPLETE_URL =
  "https://places.googleapis.com/v1/places:autocomplete";

export class GooglePlacesError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number,
  ) {
    super(message);
    this.name = "GooglePlacesError";
  }
}

interface GoogleAutocompleteResponse {
  suggestions?: {
    placePrediction?: {
      placeId: string;
      text?: {
        text: string;
      };
      structuredFormat?: {
        mainText?: {
          text: string;
        };
        secondaryText?: {
          text: string;
        };
      };
    };
  }[];
}

export async function autocompletePlaces(input: string) {
  const apiKey = process.env.GOOGLE_MAPS_API_KEY;

  if (!apiKey) {
    throw new GooglePlacesError(
      "Google Maps API key is not configured",
      500,
    );
  }

  const response = await fetch(GOOGLE_PLACES_AUTOCOMPLETE_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Goog-Api-Key": apiKey,
      "X-Goog-FieldMask":
        "suggestions.placePrediction.placeId," +
        "suggestions.placePrediction.text.text," +
        "suggestions.placePrediction.structuredFormat",
    },
    body: JSON.stringify({
      input,
      includedRegionCodes: ["in"],
    }),
    signal: AbortSignal.timeout(10000),
  });

  if (!response.ok) {
    const errorBody = await response.text();

    console.error("Google Places API error:", {
      status: response.status,
      body: errorBody,
    });

    throw new GooglePlacesError(
      "Unable to retrieve place suggestions",
      502,
    );
  }

  const data =
    (await response.json()) as GoogleAutocompleteResponse;

  return (data.suggestions ?? [])
    .filter((suggestion) => suggestion.placePrediction)
    .map((suggestion) => {
      const prediction = suggestion.placePrediction!;

      return {
        placeId: prediction.placeId,
        description: prediction.text?.text ?? "",
        mainText:
          prediction.structuredFormat?.mainText?.text ?? "",
        secondaryText:
          prediction.structuredFormat?.secondaryText?.text ?? "",
      };
    });
}


const GOOGLE_PLACES_DETAILS_URL =
  "https://places.googleapis.com/v1/places";

interface GoogleOpeningHoursPoint {
  day?: number;
  hour?: number;
  minute?: number;
  date?: {
    year: number;
    month: number;
    day: number;
  };
}

interface GoogleOpeningHoursPeriod {
  open?: GoogleOpeningHoursPoint;
  close?: GoogleOpeningHoursPoint;
}

interface GoogleOpeningHours {
  openNow?: boolean;
  weekdayDescriptions?: string[];
  periods?: GoogleOpeningHoursPeriod[];
}

export interface GooglePlaceDetailsResponse {
  id: string;

  displayName?: {
    text: string;
    languageCode?: string;
  };

  formattedAddress?: string;

  location?: {
    latitude: number;
    longitude: number;
  };

  regularOpeningHours?: GoogleOpeningHours;

  businessStatus?: string;
  googleMapsUri?: string;
}

export async function getPlaceDetails(placeId: string) {
  const apiKey = process.env.GOOGLE_MAPS_API_KEY;

  if (!apiKey) {
    throw new GooglePlacesError(
      "Google Maps API key is not configured",
      500,
    );
  }

  const url = `${GOOGLE_PLACES_DETAILS_URL}/${encodeURIComponent(placeId)}`;

  const response = await fetch(url, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
      "X-Goog-Api-Key": apiKey,
      "X-Goog-FieldMask": [
        "id",
        "displayName",
        "formattedAddress",
        "location",
        "regularOpeningHours",
        "businessStatus",
        "googleMapsUri",
      ].join(","),
    },
    signal: AbortSignal.timeout(10000),
  });

  if (!response.ok) {
    const errorBody = await response.text();

    console.error("Google Place Details API error:", {
      status: response.status,
      body: errorBody,
    });

    if (response.status === 404) {
      throw new GooglePlacesError("Place not found", 404);
    }

    throw new GooglePlacesError(
      "Unable to retrieve place details",
      502,
    );
  }

  const data =
    (await response.json()) as GooglePlaceDetailsResponse;

  if (
    !data.id ||
    !data.displayName?.text ||
    !data.location ||
    !Number.isFinite(data.location.latitude) ||
    !Number.isFinite(data.location.longitude)
  ) {
    throw new GooglePlacesError(
      "Google returned incomplete place details",
      502,
    );
  }

  return {
    placeId: data.id,
    name: data.displayName.text,
    address: data.formattedAddress ?? null,
    latitude: data.location.latitude,
    longitude: data.location.longitude,
    openingHours: data.regularOpeningHours ?? null,
    businessStatus: data.businessStatus ?? null,
    googleMapsUri: data.googleMapsUri ?? null,
  };
}