const MAPBOX_API_BASE_URL = "https://api.mapbox.com";

export class MapboxError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number,
  ) {
    super(message);
    this.name = "MapboxError";
  }
}

export function getMapboxConfig() {
  const accessToken = process.env.MAPBOX_ACCESS_TOKEN;

  if (!accessToken) {
    throw new MapboxError(
      "Mapbox access token is not configured",
      500,
    );
  }

  return {
    baseUrl: MAPBOX_API_BASE_URL,
    accessToken,
  };
}