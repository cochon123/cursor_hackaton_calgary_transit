export interface RouteProperties {
  route_id: string;
  route_short_name: string;
  route_long_name?: string;
  route_color?: string;
  route_text_color?: string;
  frequency_factor?: number;
}

export interface RouteFeature {
  type: "Feature";
  geometry: GeoJSON.LineString | GeoJSON.MultiLineString | null;
  properties: RouteProperties;
}

export interface RouteCollection {
  type: "FeatureCollection";
  features: RouteFeature[];
}

export interface StopProperties {
  stop_id: string;
  stop_name: string;
  stop_code?: string;
}

export interface StopFeature {
  type: "Feature";
  geometry: GeoJSON.Point | null;
  properties: StopProperties;
}

export interface StopCollection {
  type: "FeatureCollection";
  features: StopFeature[];
}

export interface Vehicle {
  id: string;
  vehicle_id?: string;
  route_id?: string;
  route_short_name?: string;
  latitude: number;
  longitude: number;
  bearing?: number;
  speed?: number;
  delay_seconds?: number;
  timestamp?: string;
}

export interface VehicleResponse {
  vehicles?: Vehicle[];
  features?: GeoJSON.Feature<GeoJSON.Point>[];
  updated_at?: string;
}

export interface Scenario {
  id: string;
  name: string;
  description?: string;
  created_at?: string;
  is_baseline?: boolean;
}

export interface ScenarioDiffFeature {
  type: "Feature";
  geometry: GeoJSON.LineString | null;
  properties: {
    route_id?: string;
    route_short_name?: string;
    change_type: "added" | "removed" | "modified" | "unchanged";
    frequency_factor?: number;
  };
}

export interface ScenarioDiff {
  type: "FeatureCollection";
  features: ScenarioDiffFeature[];
  stats?: {
    routes_added?: number;
    routes_removed?: number;
    routes_modified?: number;
    trips_delta?: number;
  };
}

export interface FrequencyCell {
  position: [number, number];
  headway_minutes: number;
  trip_count?: number;
}

export interface FrequencyResponse {
  hour: number;
  cells?: FrequencyCell[];
  features?: GeoJSON.Feature<GeoJSON.Point>[];
  grid?: Array<{
    lon: number;
    lat: number;
    headway: number;
    weight?: number;
  }>;
}

export interface NetworkSummary {
  route_count: number;
  unique_route_names?: number;
  stop_count: number;
  trip_count?: number;
  total_km?: number;
  agency_name?: string;
  vehicle_count_live?: number;
}

export type LayerName = "routes" | "stops" | "vehicles" | "frequency" | "diff";

export interface LayerRefreshEvent {
  type: "LAYER_REFRESH";
  layers: LayerName[];
  timestamp?: string;
}

export interface ScenarioUpdatedEvent {
  type: "SCENARIO_UPDATED";
  scenario_id: string;
  action?: "created" | "deleted" | "patched";
  timestamp?: string;
}

export interface ExportReadyEvent {
  type: "EXPORT_READY";
  path: string;
  timestamp?: string;
}

export interface ViewChangedEvent {
  type: "VIEW_CHANGED";
  route: string;
  timestamp?: string;
}

export interface UICommandEvent {
  type: "UI_COMMAND";
  action: "focus_route" | "show_frequency" | "show_live";
  route?: string;
  hour?: number;
  bounds?: {
    center_lon: number;
    center_lat: number;
    min_lon?: number;
    min_lat?: number;
    max_lon?: number;
    max_lat?: number;
  };
  timestamp?: string;
}

export type WSEvent =
  | LayerRefreshEvent
  | ScenarioUpdatedEvent
  | ExportReadyEvent
  | ViewChangedEvent
  | UICommandEvent;
