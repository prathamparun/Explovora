export interface MapboxWaypoint {
    name: string;
    location: [number, number];
    distance: number;
  }
  
  export interface MapboxMatrixResponse {
    code: string;
    message?: string;
    durations?: (number | null)[][];
    distances?: (number | null)[][];
    sources?: MapboxWaypoint[];
    destinations?: MapboxWaypoint[];
  }
  
  export interface TravelMatrix {
    durations: (number | null)[][];
    distances: (number | null)[][];
  }