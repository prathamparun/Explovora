import { llmService } from "../../integrations/llm/llm.service";
import type {
  DestinationResearch,
  DestinationResearchResult,
  OptimizationInput,
  OptimizationStrategy,
  VisitDuration,
} from "./optimization.types";

const MIN_VISIT_DURATION = 15;
const MAX_VISIT_DURATION = 240;
const MIN_DESCRIPTION_WORDS = 80;
const MAX_DESCRIPTION_WORDS = 170;

type DestinationCategory =
  | "BOTANICAL_GARDEN"
  | "PARK"
  | "MUSEUM"
  | "ZOO"
  | "AMUSEMENT_PARK"
  | "FORT"
  | "PALACE"
  | "MONUMENT"
  | "RELIGIOUS_SITE"
  | "SHOPPING_MALL"
  | "BEACH"
  | "DEFAULT";

const CATEGORY_DURATIONS: Record<DestinationCategory, number> = {
  BOTANICAL_GARDEN: 180,
  PARK: 120,
  MUSEUM: 120,
  ZOO: 180,
  AMUSEMENT_PARK: 240,
  FORT: 105,
  PALACE: 105,
  MONUMENT: 60,
  RELIGIOUS_SITE: 60,
  SHOPPING_MALL: 120,
  BEACH: 120,
  DEFAULT: 60,
};

const STRATEGY_MULTIPLIERS: Record<OptimizationStrategy, number> = {
  BALANCED: 1,
  RELAXED: 1.25,
  MAXIMUM_COVERAGE: 0.8,
};

function getDestinationCategory(name: string): DestinationCategory {
  const normalized = name.toLowerCase();

  if (
    normalized.includes("botanical garden") ||
    normalized.includes("botanic garden") ||
    normalized.includes("garden")
  ) {
    return "BOTANICAL_GARDEN";
  }

  if (
    normalized.includes("amusement park") ||
    normalized.includes("theme park")
  ) {
    return "AMUSEMENT_PARK";
  }

  if (normalized.includes("zoo")) {
    return "ZOO";
  }

  if (normalized.includes("national park")) {
    return "PARK";
  }

  if (
    normalized.includes("museum") ||
    normalized.includes("art gallery")
  ) {
    return "MUSEUM";
  }

  if (
    normalized.includes("fort") ||
    normalized.includes("fortress")
  ) {
    return "FORT";
  }

  if (normalized.includes("palace")) {
    return "PALACE";
  }

  if (
    normalized.includes("temple") ||
    normalized.includes("church") ||
    normalized.includes("mosque") ||
    normalized.includes("gurudwara")
  ) {
    return "RELIGIOUS_SITE";
  }

  if (
    normalized.includes("monument") ||
    normalized.includes("memorial")
  ) {
    return "MONUMENT";
  }

  if (
    normalized.includes("mall") ||
    normalized.includes("shopping centre") ||
    normalized.includes("shopping center")
  ) {
    return "SHOPPING_MALL";
  }

  if (normalized.includes("beach")) {
    return "BEACH";
  }

  if (
    normalized.includes("park") ||
    normalized.includes("lake")
  ) {
    return "PARK";
  }

  return "DEFAULT";
}

function clampDuration(value: number): number {
  return Math.min(
    MAX_VISIT_DURATION,
    Math.max(MIN_VISIT_DURATION, Math.round(value / 5) * 5),
  );
}

function estimateFallbackDurations(
  destinationName: string,
): Record<OptimizationStrategy, number> {
  const category = getDestinationCategory(destinationName);
  const baseDuration = CATEGORY_DURATIONS[category];

  return {
    BALANCED: baseDuration,
    RELAXED: clampDuration(
      baseDuration * STRATEGY_MULTIPLIERS.RELAXED,
    ),
    MAXIMUM_COVERAGE: clampDuration(
      baseDuration * STRATEGY_MULTIPLIERS.MAXIMUM_COVERAGE,
    ),
  };
}

function createFallbackResearch(
  input: OptimizationInput,
): DestinationResearch[] {
  return input.destinations.map((destination) => ({
    destinationId: destination.id,
    destinationName: destination.name,
    description:
      "Destination-specific research is currently unavailable. Check official visitor information before planning your visit.",
    famousFor: [],
    highlights: [],
    mustDoActivities: [],
    practicalTips: [
      "Verify current visitor information before your visit.",
    ],
    estimatedDurations: estimateFallbackDurations(destination.name),
  }));
}

function extractJSON(text: string): unknown {
  const cleaned = text
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "");

  try {
    return JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");

    if (start === -1 || end === -1 || end <= start) {
      throw new Error("LLM response does not contain valid JSON");
    }

    return JSON.parse(cleaned.slice(start, end + 1));
  }
}

function getTripDurationDays(input: OptimizationInput): number {
  const start = new Date(input.trip.startDate);
  const end = new Date(input.trip.endDate);

  const difference = Math.round(
    (Date.UTC(
      end.getUTCFullYear(),
      end.getUTCMonth(),
      end.getUTCDate(),
    ) -
      Date.UTC(
        start.getUTCFullYear(),
        start.getUTCMonth(),
        start.getUTCDate(),
      )) /
      86400000,
  );

  return difference + 1;
}

function buildPrompt(input: OptimizationInput): string {
  const { trip, destinations } = input;

  return `
You are an expert travel destination researcher and travel planning specialist.

Your task is to create detailed, informative and destination-specific visitor guides for every selected destination.

You must provide useful information that helps someone understand what the destination offers, why it is worth visiting and what they can actually do there.

COMPLETE TRIP CONTEXT:

Trip duration: ${getTripDurationDays(input)} days
Start date: ${trip.startDate.toISOString().slice(0, 10)}
End date: ${trip.endDate.toISOString().slice(0, 10)}
Daily available time: ${trip.startTime} to ${trip.endTime}
Transportation mode: ${trip.transportationMode}
Group size: ${trip.groupSize}
Interests: ${JSON.stringify(trip.interests)}

SELECTED DESTINATIONS:

${JSON.stringify(
  destinations.map((destination) => ({
    destinationId: destination.id,
    name: destination.name,
    priority: destination.priority,
    required: destination.required,
  })),
)}

DESTINATION RESEARCH REQUIREMENTS:

Research every destination independently.

For each destination, provide the following:

1. DESCRIPTION:
   - Write between 100 and 150 words.
   - Explain what the destination actually is.
   - Describe its history, significance, character or distinctive features where relevant.
   - Explain what visitors can expect to experience.
   - Mention notable attractions or features within the destination.
   - Make the description informative and specific to that destination.
   - Avoid generic introductory sentences.
   - Do not repeat the destination name unnecessarily.
   - Do not invent historical facts or unsupported claims.

2. FAMOUS FOR:
   - Provide 3 to 5 specific characteristics, attractions or experiences.
   - Avoid generic statements that could apply to any destination.

3. HIGHLIGHTS:
   - Provide 3 to 5 specific things worth seeing.
   - Use actual attractions, landmarks, architectural features or notable areas.

4. MUST-DO ACTIVITIES:
   - Provide 2 to 5 meaningful visitor activities.
   - Describe concrete activities rather than generic statements such as "explore the destination".

5. PRACTICAL TIPS:
   - Provide 2 to 3 useful visitor suggestions.
   - Include relevant advice about visiting, exploring, accessibility, planning or crowd management.
   - Do not invent current opening hours, prices or operating conditions.

DURATION ESTIMATION:

Provide three independent exploration-duration estimates for each destination.

Consider:
- Physical size of the destination.
- Number of important attractions.
- Typical visitor activities.
- Walking and exploration time.
- Group size.
- User interests.
- Available daily schedule.
- Whether visitors explore major highlights or the destination thoroughly.

STRATEGY DEFINITIONS:

BALANCED:
Allow enough time to explore the main attractions comfortably without spending excessive time on individual activities.

RELAXED:
Allow more exploration time, additional activities, breaks and a comfortable pace.

MAXIMUM_COVERAGE:
Estimate the realistic minimum time needed to experience the major highlights without unnecessarily extending the visit.

DURATION RULES:

- Maximum Coverage must not mean rushing unrealistically.
- Relaxed must have a longer or equal duration compared with Balanced.
- Maximum Coverage must have a shorter or equal duration compared with Balanced.
- Durations must represent realistic exploration requirements.
- Do not shorten visits merely to make every destination fit into the trip.
- Estimate each destination independently.
- Required destinations must not receive artificially shorter estimates.
- All durations must be integers between 15 and 240 minutes.
- Use multiples of five.
- Return exactly one result for every destination.

ACCURACY RULES:

- Do not invent attractions, historical information or activities.
- If you are uncertain about a specific detail, omit it rather than fabricate it.
- Do not invent opening hours, travel times, coordinates, prices or current operating information.
- Do not invent destination IDs.
- Use the exact destination IDs supplied in the input.
- Do not reuse the same generic description for multiple destinations.
- Do not use generic filler text to satisfy the word requirement.
- Make the content relevant to the destination and the user's interests.

OUTPUT REQUIREMENTS:

Return valid JSON only.
Do not include markdown code fences.
Do not include explanations outside the JSON.

REQUIRED JSON STRUCTURE:

{
  "destinations": [
    {
      "destinationId": "existing-id",
      "description": "A detailed destination-specific description between 100 and 150 words.",
      "famousFor": [
        "Specific characteristic",
        "Specific attraction",
        "Specific experience"
      ],
      "highlights": [
        "Specific highlight",
        "Specific highlight",
        "Specific highlight"
      ],
      "mustDoActivities": [
        "Specific activity",
        "Specific activity"
      ],
      "practicalTips": [
        "Useful visitor suggestion",
        "Useful visitor suggestion"
      ],
      "estimatedDurations": {
        "BALANCED": 120,
        "RELAXED": 150,
        "MAXIMUM_COVERAGE": 90
      }
    }
  ]
}
`;
}

function isStringArray(
  value: unknown,
  minimum: number,
  maximum: number,
): value is string[] {
  return (
    Array.isArray(value) &&
    value.length >= minimum &&
    value.length <= maximum &&
    value.every(
      (item) =>
        typeof item === "string" &&
        item.trim().length > 0,
    )
  );
}

function getWordCount(value: string): number {
  return value.trim().split(/\s+/).filter(Boolean).length;
}

function isValidDescription(value: unknown): value is string {
  if (typeof value !== "string") {
    return false;
  }

  const wordCount = getWordCount(value);

  return (
    wordCount >= MIN_DESCRIPTION_WORDS &&
    wordCount <= MAX_DESCRIPTION_WORDS
  );
}

function isValidDuration(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isInteger(value) &&
    value >= MIN_VISIT_DURATION &&
    value <= MAX_VISIT_DURATION &&
    value % 5 === 0
  );
}

function isValidStrategyDurations(
  value: unknown,
): value is Record<OptimizationStrategy, number> {
  if (!value || typeof value !== "object") {
    return false;
  }

  const durations = value as Record<string, unknown>;

  if (
    !isValidDuration(durations.BALANCED) ||
    !isValidDuration(durations.RELAXED) ||
    !isValidDuration(durations.MAXIMUM_COVERAGE)
  ) {
    return false;
  }

  return (
    durations.RELAXED >= durations.BALANCED &&
    durations.MAXIMUM_COVERAGE <= durations.BALANCED
  );
}

function getInvalidResearchReason(
  result: Record<string, unknown>,
): string | null {
  if (!isValidDescription(result.description)) {
    return "Description must contain between 80 and 170 words";
  }

  if (!isStringArray(result.famousFor, 3, 5)) {
    return "Famous For must contain 3 to 5 specific entries";
  }

  if (!isStringArray(result.highlights, 3, 5)) {
    return "Highlights must contain 3 to 5 entries";
  }

  if (!isStringArray(result.mustDoActivities, 2, 5)) {
    return "Must-do Activities must contain 2 to 5 entries";
  }

  if (!isStringArray(result.practicalTips, 2, 3)) {
    return "Practical Tips must contain 2 to 3 entries";
  }

  if (!isValidStrategyDurations(result.estimatedDurations)) {
    return "Invalid strategy-specific duration estimates";
  }

  return null;
}

function parseResearch(
  parsed: unknown,
  input: OptimizationInput,
): DestinationResearch[] {
  if (!parsed || typeof parsed !== "object") {
    throw new Error("Invalid destination research response");
  }

  const results = (parsed as Record<string, unknown>).destinations;

  if (!Array.isArray(results)) {
    throw new Error("Destination research results are missing");
  }

  const valid = new Map<string, DestinationResearch>();

  const invalidReasons = new Map<string, string>();

  for (const item of results) {
    if (!item || typeof item !== "object") {
      continue;
    }

    const result = item as Record<string, unknown>;

    if (typeof result.destinationId !== "string") {
      continue;
    }

    const destination = input.destinations.find(
      (item) => item.id === result.destinationId,
    );

    if (!destination) {
      continue;
    }

    const invalidReason = getInvalidResearchReason(result);

    if (invalidReason) {
      invalidReasons.set(destination.id, invalidReason);
      continue;
    }

    valid.set(destination.id, {
      destinationId: destination.id,
      destinationName: destination.name,
      description: (result.description as string).trim(),
      famousFor: result.famousFor as string[],
      highlights: result.highlights as string[],
      mustDoActivities: result.mustDoActivities as string[],
      practicalTips: result.practicalTips as string[],
      estimatedDurations:
        result.estimatedDurations as Record<
          OptimizationStrategy,
          number
        >,
    });
  }

  const missing = input.destinations.filter(
    (destination) => !valid.has(destination.id),
  );

  if (missing.length > 0) {
    console.warn(
      "[Destination Research] Some destinations received fallback research:",
    );

    for (const destination of missing) {
      console.warn(
        `${destination.name}: ${
          invalidReasons.get(destination.id) ??
          "Research result missing from LLM response"
        }`,
      );
    }
  }

  return input.destinations.map(
    (destination) =>
      valid.get(destination.id) ??
      createFallbackResearch({
        ...input,
        destinations: [destination],
      })[0],
  );
}

function buildDurationSets(
  research: DestinationResearch[],
): Record<OptimizationStrategy, VisitDuration[]> {
  const strategies: OptimizationStrategy[] = [
    "BALANCED",
    "RELAXED",
    "MAXIMUM_COVERAGE",
  ];

  return Object.fromEntries(
    strategies.map((strategy) => [
      strategy,
      research.map((destination) => ({
        destinationId: destination.destinationId,
        durationMinutes: destination.estimatedDurations[strategy],
      })),
    ]),
  ) as Record<OptimizationStrategy, VisitDuration[]>;
}

export async function researchDestinationsWithAI(
  input: OptimizationInput,
): Promise<DestinationResearchResult> {
  if (input.destinations.length === 0) {
    return {
      durations: {
        BALANCED: [],
        RELAXED: [],
        MAXIMUM_COVERAGE: [],
      },
      research: [],
    };
  }

  try {
    const response = await llmService.generate(
      buildPrompt(input),
      {
        temperature: 0.2,
        maxTokens: 8000,
      },
    );

    const parsed = extractJSON(response.text);
    const research = parseResearch(parsed, input);

    return {
      durations: buildDurationSets(research),
      research,
    };
  } catch (error) {
    console.error(
      "[Destination Research] Generation failed:",
      error instanceof Error ? error.message : error,
    );

    const research = createFallbackResearch(input);

    return {
      durations: buildDurationSets(research),
      research,
    };
  }
}

export function estimateVisitDuration(
  destination: {
    id: string;
    name: string;
  },
): VisitDuration {
  return {
    destinationId: destination.id,
    durationMinutes:
      estimateFallbackDurations(destination.name).BALANCED,
  };
}

export function estimateVisitDurations(
  destinations: {
    id: string;
    name: string;
  }[],
): VisitDuration[] {
  return destinations.map(estimateVisitDuration);
}

export async function estimateVisitDurationsWithAI(
  destinations: {
    id: string;
    name: string;
    latitude: number;
    longitude: number;
    priority: number;
    required: boolean;
    openingHours: unknown;
  }[],
): Promise<VisitDuration[]> {
  const fallback = estimateVisitDurations(destinations);

  try {
    const response = await llmService.generate(
      `
Estimate balanced exploration durations for these destinations.
Return JSON only:
{
  "estimates": [
    {
      "destinationId": "existing-id",
      "durationMinutes": 120
    }
  ]
}

Destinations:
${JSON.stringify(
  destinations.map((destination) => ({
    destinationId: destination.id,
    name: destination.name,
  })),
)}

Durations must be integers between 15 and 240 minutes.
`,
      {
        temperature: 0.2,
        maxTokens: 2000,
      },
    );

    const parsed = extractJSON(response.text);

    if (!parsed || typeof parsed !== "object") {
      return fallback;
    }

    const estimates = (parsed as Record<string, unknown>).estimates;

    if (!Array.isArray(estimates)) {
      return fallback;
    }

    const valid = new Map<string, number>();

    for (const item of estimates) {
      if (!item || typeof item !== "object") {
        continue;
      }

      const estimate = item as Record<string, unknown>;

      if (
        typeof estimate.destinationId === "string" &&
        isValidDuration(estimate.durationMinutes) &&
        destinations.some(
          (destination) => destination.id === estimate.destinationId,
        )
      ) {
        valid.set(
          estimate.destinationId,
          estimate.durationMinutes,
        );
      }
    }

    return fallback.map((item) => ({
      ...item,
      durationMinutes:
        valid.get(item.destinationId) ?? item.durationMinutes,
    }));
  } catch (error) {
    console.error(
      "[Destination Research] Legacy duration estimation failed:",
      error instanceof Error ? error.message : error,
    );

    return fallback;
  }
}