import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("../../../integrations/llm/llm.service", () => ({
  llmService: {
    generate: vi.fn(),
  },
}));

import { llmService } from "../../../integrations/llm/llm.service";
import {
  estimateVisitDuration,
  estimateVisitDurations,
  estimateVisitDurationsWithAI,
} from "../duration-estimation.service";
import type { OptimizationDestination } from "../optimization.types";

const mockGenerate = vi.mocked(llmService.generate);

const destinations: OptimizationDestination[] = [
  {
    id: "dest-1",
    name: "Red Fort",
    latitude: 28.6562,
    longitude: 77.241,
    priority: 5,
    required: true,
    openingHours: null,
  },
  {
    id: "dest-2",
    name: "National Museum",
    latitude: 28.6118,
    longitude: 77.2195,
    priority: 3,
    required: false,
    openingHours: null,
  },
];

describe("duration estimation", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("heuristic estimation", () => {
    it("returns 60 minutes for unknown destinations", () => {
      expect(
        estimateVisitDuration({
          ...destinations[0],
          name: "Unknown Attraction",
        }),
      ).toEqual({
        destinationId: "dest-1",
        durationMinutes: 60,
      });
    });

    it("returns 120 minutes for museums", () => {
      expect(
        estimateVisitDuration(destinations[1]).durationMinutes,
      ).toBe(120);
    });

    it("returns 75 minutes for forts", () => {
      expect(
        estimateVisitDuration(destinations[0]).durationMinutes,
      ).toBe(75);
    });

    it("returns heuristic estimates for all destinations", () => {
      expect(estimateVisitDurations(destinations)).toEqual([
        { destinationId: "dest-1", durationMinutes: 75 },
        { destinationId: "dest-2", durationMinutes: 120 },
      ]);
    });
  });

  describe("AI estimation", () => {
    it("uses valid AI estimates", async () => {
      mockGenerate.mockResolvedValue({
        model: "google.gemma-3-12b-it",
        text: JSON.stringify({
          estimates: [
            {
              destinationId: "dest-1",
              durationMinutes: 90,
            },
            {
              destinationId: "dest-2",
              durationMinutes: 150,
            },
          ],
        }),
      });

      const result = await estimateVisitDurationsWithAI(destinations);

      expect(result).toEqual([
        { destinationId: "dest-1", durationMinutes: 90 },
        { destinationId: "dest-2", durationMinutes: 150 },
      ]);
    });

    it("supports JSON wrapped in Markdown fences", async () => {
      mockGenerate.mockResolvedValue({
        model: "google.gemma-3-12b-it",
        text: '```json\n{"estimates":[{"destinationId":"dest-1","durationMinutes":90},{"destinationId":"dest-2","durationMinutes":150}]}\n```',
      });

      const result = await estimateVisitDurationsWithAI(destinations);

      expect(result[0].durationMinutes).toBe(90);
      expect(result[1].durationMinutes).toBe(150);
    });

    it("uses heuristic fallback for missing estimates", async () => {
      mockGenerate.mockResolvedValue({
        model: "google.gemma-3-12b-it",
        text: JSON.stringify({
          estimates: [
            {
              destinationId: "dest-1",
              durationMinutes: 90,
            },
          ],
        }),
      });

      const result = await estimateVisitDurationsWithAI(destinations);

      expect(result).toEqual([
        { destinationId: "dest-1", durationMinutes: 90 },
        { destinationId: "dest-2", durationMinutes: 120 },
      ]);
    });

    it("ignores unknown destination IDs", async () => {
      mockGenerate.mockResolvedValue({
        model: "google.gemma-3-12b-it",
        text: JSON.stringify({
          estimates: [
            {
              destinationId: "unknown-id",
              durationMinutes: 90,
            },
          ],
        }),
      });

      const result = await estimateVisitDurationsWithAI(destinations);

      expect(result).toEqual([
        { destinationId: "dest-1", durationMinutes: 75 },
        { destinationId: "dest-2", durationMinutes: 120 },
      ]);
    });

    it("rejects estimates outside configured bounds", async () => {
      mockGenerate.mockResolvedValue({
        model: "google.gemma-3-12b-it",
        text: JSON.stringify({
          estimates: [
            {
              destinationId: "dest-1",
              durationMinutes: 500,
            },
            {
              destinationId: "dest-2",
              durationMinutes: 10,
            },
          ],
        }),
      });

      const result = await estimateVisitDurationsWithAI(destinations);

      expect(result).toEqual([
        { destinationId: "dest-1", durationMinutes: 75 },
        { destinationId: "dest-2", durationMinutes: 120 },
      ]);
    });

    it("uses heuristic fallback when the LLM returns invalid JSON", async () => {
      mockGenerate.mockResolvedValue({
        model: "google.gemma-3-12b-it",
        text: "This is not JSON",
      });

      const result = await estimateVisitDurationsWithAI(destinations);

      expect(result).toEqual([
        { destinationId: "dest-1", durationMinutes: 75 },
        { destinationId: "dest-2", durationMinutes: 120 },
      ]);
    });

    it("uses heuristic fallback when the LLM request fails", async () => {
      mockGenerate.mockRejectedValue(new Error("Bedrock unavailable"));

      const result = await estimateVisitDurationsWithAI(destinations);

      expect(result).toEqual([
        { destinationId: "dest-1", durationMinutes: 75 },
        { destinationId: "dest-2", durationMinutes: 120 },
      ]);
    });

    it("returns an empty array without calling the LLM for empty input", async () => {
      const result = await estimateVisitDurationsWithAI([]);

      expect(result).toEqual([]);
      expect(mockGenerate).not.toHaveBeenCalled();
    });
  });
});