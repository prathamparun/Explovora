import {
    getMapboxConfig,
    MapboxError,
  } from "./mapbox.config";
  
  import type {
    MapboxMatrixResponse,
    TravelMatrix,
  } from "./mapbox.types";
  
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
              (Number.isFinite(value) && value >= 0),
          ),
      )
    );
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
  
    const data =
      (await response.json()) as MapboxMatrixResponse;
  
    if (
      data.code !== "Ok" ||
      !data.durations ||
      !data.distances
    ) {
      throw new MapboxError(
        data.message ?? "Invalid travel matrix response",
        502,
      );
    }
  
    const expectedSize = locations.length;
  
    if (
      !validateMatrix(data.durations, expectedSize) ||
      !validateMatrix(data.distances, expectedSize)
    ) {
      throw new MapboxError(
        "Mapbox returned an invalid travel matrix",
        502,
      );
    }
  
    return {
      durations: data.durations,
      distances: data.distances,
    };
  }