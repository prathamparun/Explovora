import {
    getMapboxConfig,
    MapboxError,
  } from "./mapbox.config";
  
  import type {
    MapboxMatrixResponse,
    TravelMatrix,
  } from "./mapbox.types";
  
  const MAX_MATRIX_COORDINATES = 25;
  
  export interface MatrixCoordinate {
    latitude: number;
    longitude: number;
  }
  
  function validateCoordinates(locations: MatrixCoordinate[]) {
    if (locations.length < 2) {
      throw new MapboxError(
        "At least two locations are required",
        400,
      );
    }
  
    if (locations.length > MAX_MATRIX_COORDINATES) {
      throw new MapboxError(
        `A maximum of ${MAX_MATRIX_COORDINATES} locations is supported`,
        400,
      );
    }
  
    for (const location of locations) {
      if (
        !Number.isFinite(location.latitude) ||
        !Number.isFinite(location.longitude) ||
        location.latitude < -90 ||
        location.latitude > 90 ||
        location.longitude < -180 ||
        location.longitude > 180
      ) {
        throw new MapboxError(
          "Invalid destination coordinates",
          400,
        );
      }
    }
  }
  
  function validateMatrix(
    matrix: (number | null)[][],
    expectedSize: number,
  ) {
    return (
      matrix.length === expectedSize &&
      matrix.every(
        (row) =>
          row.length === expectedSize &&
          row.every(
            (value) =>
              value === null ||
              (typeof value === "number" &&
                Number.isFinite(value) &&
                value >= 0),
          ),
      )
    );
  }
  
  function validateMapboxResponse(
    data: unknown,
    expectedSize: number,
  ): TravelMatrix {
    if (
      typeof data !== "object" ||
      data === null ||
      !("code" in data) ||
      !("durations" in data) ||
      !("distances" in data)
    ) {
      throw new MapboxError(
        "Invalid Mapbox Matrix API response",
        502,
      );
    }
  
    const response = data as MapboxMatrixResponse;
  
    if (response.code !== "Ok") {
      throw new MapboxError(
        response.message ?? "Mapbox Matrix API request failed",
        502,
      );
    }
  
    if (
      !Array.isArray(response.durations) ||
      !Array.isArray(response.distances) ||
      !validateMatrix(response.durations, expectedSize) ||
      !validateMatrix(response.distances, expectedSize)
    ) {
      throw new MapboxError(
        "Mapbox returned an invalid travel matrix",
        502,
      );
    }
  
    return {
      durations: response.durations,
      distances: response.distances,
    };
  }
  
  export async function getDrivingMatrix(
    locations: MatrixCoordinate[],
  ): Promise<TravelMatrix> {
    validateCoordinates(locations);
  
    const coordinates = locations
      .map(
        ({ latitude, longitude }) =>
          `${longitude},${latitude}`,
      )
      .join(";");
  
    const { baseUrl, accessToken } = getMapboxConfig();
  
    const url = new URL(
      `${baseUrl}/directions-matrix/v1/mapbox/driving/${coordinates}`,
    );
  
    url.searchParams.set("access_token", accessToken);
    url.searchParams.set("annotations", "duration,distance");
  
    let response: Response;
  
    try {
      response = await fetch(url, {
        signal: AbortSignal.timeout(15000),
      });
    } catch {
      throw new MapboxError(
        "Unable to connect to Mapbox Matrix API",
        502,
      );
    }
  
    if (!response.ok) {
      console.error("Mapbox Matrix API error:", {
        status: response.status,
        body: await response.text(),
      });
  
      throw new MapboxError(
        "Unable to calculate travel matrix",
        502,
      );
    }
  
    let data: unknown;
  
    try {
      data = await response.json();
    } catch {
      throw new MapboxError(
        "Mapbox returned an invalid JSON response",
        502,
      );
    }
  
    return validateMapboxResponse(data, locations.length);
  }