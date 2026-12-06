export interface PlaceSuggestion {
    placeId: string;
    description: string;
    mainText: string;
    secondaryText: string;
  }
  
  export interface Destination {
    id: string;
    googlePlaceId: string;
    name: string;
    address: string;
    latitude: number;
    longitude: number;
    openingHours: unknown;
    tripDestinationId: string;
    priority: number;
    required: boolean;
    notes: string | null;
    addedAt: string;
  }