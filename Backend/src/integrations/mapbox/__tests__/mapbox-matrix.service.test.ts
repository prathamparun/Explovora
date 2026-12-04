import {
    afterEach,
    beforeEach,
    describe,
    expect,
    it,
    vi,
  } from "vitest";
  
  import {
    getDrivingMatrix,
  } from "../mapbox-matrix.service";
  
  import {
    MapboxError,
  } from "../mapbox.config";
  
  const validLocations = [
    { latitude: 28.6139, longitude: 77.2090 },
    { latitude: 28.6129, longitude: 77.2295 },
  ];
  
  const validResponse = {
    code: "Ok",
    durations: [
      [0, 1156],
      [927.5, 0],
    ],
    distances: [
      [0, 11027],
      [5579, 0],
    ],
  };
  
  function mockFetchResponse(
    body: unknown,
    status = 200,
  ) {
    return new Response(
      JSON.stringify(body),
      {
        status,
        headers: {
          "Content-Type": "application/json",
        },
      },
    );
  }
  
  describe("getDrivingMatrix", () => {
    beforeEach(() => {
      vi.stubEnv("MAPBOX_ACCESS_TOKEN", "test-token");
    });
  
    afterEach(() => {
      vi.restoreAllMocks();
      vi.unstubAllGlobals();
      vi.unstubAllEnvs();
    });
  
    it("returns a valid travel matrix", async () => {
      const fetchMock = vi.fn().mockResolvedValue(
        mockFetchResponse(validResponse),
      );
  
      vi.stubGlobal("fetch", fetchMock);
  
      const result = await getDrivingMatrix(validLocations);
  
      expect(result).toEqual({
        durations: validResponse.durations,
        distances: validResponse.distances,
      });
  
      expect(fetchMock).toHaveBeenCalledOnce();
    });
  
    it("throws an error when fewer than two locations are provided", async () => {
      await expect(
        getDrivingMatrix([validLocations[0]]),
      ).rejects.toMatchObject({
        statusCode: 400,
      });
    });
  
    it("throws an error when more than 25 locations are provided", async () => {
      const locations = Array.from(
        { length: 26 },
        () => ({
          latitude: 28.6139,
          longitude: 77.2090,
        }),
      );
  
      await expect(
        getDrivingMatrix(locations),
      ).rejects.toMatchObject({
        statusCode: 400,
      });
    });
  
    it("rejects invalid coordinates", async () => {
      const locations = [
        { latitude: 91, longitude: 77.2090 },
        { latitude: 28.6129, longitude: 77.2295 },
      ];
  
      await expect(
        getDrivingMatrix(locations),
      ).rejects.toMatchObject({
        statusCode: 400,
      });
    });
  
    it("rejects non-finite coordinates", async () => {
      const locations = [
        { latitude: NaN, longitude: 77.2090 },
        { latitude: 28.6129, longitude: 77.2295 },
      ];
  
      await expect(
        getDrivingMatrix(locations),
      ).rejects.toMatchObject({
        statusCode: 400,
      });
    });
  
    it("throws an error when Mapbox returns a non-OK response", async () => {
      const fetchMock = vi.fn().mockResolvedValue(
        mockFetchResponse(
          { message: "Unauthorized" },
          401,
        ),
      );
  
      vi.stubGlobal("fetch", fetchMock);
      vi.spyOn(console, "error").mockImplementation(() => {});
  
      await expect(
        getDrivingMatrix(validLocations),
      ).rejects.toMatchObject({
        statusCode: 502,
      });
    });
  
    it("rejects malformed JSON responses", async () => {
      const fetchMock = vi.fn().mockResolvedValue(
        new Response("{invalid-json", {
          status: 200,
        }),
      );
  
      vi.stubGlobal("fetch", fetchMock);
  
      await expect(
        getDrivingMatrix(validLocations),
      ).rejects.toThrow(
        "Mapbox returned an invalid JSON response",
      );
    });
  
    it("rejects invalid matrix dimensions", async () => {
      const fetchMock = vi.fn().mockResolvedValue(
        mockFetchResponse({
          code: "Ok",
          durations: [[0, 100]],
          distances: [[0, 500]],
        }),
      );
  
      vi.stubGlobal("fetch", fetchMock);
  
      await expect(
        getDrivingMatrix(validLocations),
      ).rejects.toThrow(
        "Mapbox returned an invalid travel matrix",
      );
    });
  
    it("rejects negative matrix values", async () => {
      const fetchMock = vi.fn().mockResolvedValue(
        mockFetchResponse({
          code: "Ok",
          durations: [
            [0, -100],
            [100, 0],
          ],
          distances: validResponse.distances,
        }),
      );
  
      vi.stubGlobal("fetch", fetchMock);
  
      await expect(
        getDrivingMatrix(validLocations),
      ).rejects.toThrow(
        "Mapbox returned an invalid travel matrix",
      );
    });
  
    it("rejects non-numeric matrix values", async () => {
      const fetchMock = vi.fn().mockResolvedValue(
        mockFetchResponse({
          code: "Ok",
          durations: [
            [0, "invalid"],
            [100, 0],
          ],
          distances: validResponse.distances,
        }),
      );
  
      vi.stubGlobal("fetch", fetchMock);
  
      await expect(
        getDrivingMatrix(validLocations),
      ).rejects.toThrow(
        "Mapbox returned an invalid travel matrix",
      );
    });
  
    it("preserves null values for unavailable routes", async () => {
      const response = {
        code: "Ok",
        durations: [
          [0, null],
          [100, 0],
        ],
        distances: [
          [0, null],
          [500, 0],
        ],
      };
  
      const fetchMock = vi.fn().mockResolvedValue(
        mockFetchResponse(response),
      );
  
      vi.stubGlobal("fetch", fetchMock);
  
      const result = await getDrivingMatrix(validLocations);
  
      expect(result).toEqual({
        durations: response.durations,
        distances: response.distances,
      });
    });
  
    it("handles network failures", async () => {
      const fetchMock = vi.fn().mockRejectedValue(
        new Error("Network unavailable"),
      );
  
      vi.stubGlobal("fetch", fetchMock);
  
      await expect(
        getDrivingMatrix(validLocations),
      ).rejects.toThrow(
        "Unable to connect to Mapbox Matrix API",
      );
    });
  
    it("throws an error when Mapbox configuration is missing", async () => {
      vi.stubEnv("MAPBOX_ACCESS_TOKEN", "");
  
      await expect(
        getDrivingMatrix(validLocations),
      ).rejects.toBeInstanceOf(MapboxError);
    });
  });