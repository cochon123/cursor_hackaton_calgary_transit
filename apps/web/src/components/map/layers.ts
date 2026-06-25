import { PathLayer, ScatterplotLayer } from "@deck.gl/layers";
import { HexagonLayer } from "@deck.gl/aggregation-layers";
import type { Layer } from "@deck.gl/core";
import { diffColor, delayColor, routeColor } from "@/lib/colors";
import type {
  FrequencyResponse,
  RouteFeature,
  ScenarioDiffFeature,
  StopFeature,
  Vehicle,
} from "@/lib/types";
import type { SimVehicle } from "@/lib/schedule";

function linePaths(feature: RouteFeature): [number, number][][] {
  if (!feature.geometry) return [];
  if (feature.geometry.type === "LineString") {
    return [feature.geometry.coordinates as [number, number][]];
  }
  if (feature.geometry.type === "MultiLineString") {
    return feature.geometry.coordinates as [number, number][][];
  }
  return [];
}

function isValidPath(path: [number, number][]): boolean {
  return path.length >= 2 && path.every(([lon, lat]) => Number.isFinite(lon) && Number.isFinite(lat));
}

function isValidVehicle(v: Vehicle): boolean {
  return Number.isFinite(v.latitude) && Number.isFinite(v.longitude);
}

/** Stable draw order when multiple buses share the same coordinates. */
const OVERLAY_LAYER_PARAMETERS = {
  depthCompare: "always" as const,
  depthWriteEnabled: false,
};

function sortByStableId<T extends { id: string }>(items: T[]): T[] {
  return [...items].sort((a, b) => a.id.localeCompare(b.id));
}

export function createRouteLayer(
  routes: RouteFeature[],
  options?: {
    widthScale?: number;
    opacity?: number;
    highlightedRoute?: string | null;
    layerId?: string;
  }
): Layer {
  const highlight = options?.highlightedRoute ?? null;

  const data = routes.flatMap((feature) =>
    linePaths(feature)
      .filter(isValidPath)
      .map((path) => ({
        path,
        properties: feature.properties,
      }))
  );

  return new PathLayer({
    id: options?.layerId ?? "route-layer",
    data,
    pickable: true,
    widthUnits: "pixels",
    widthMinPixels: 2,
    widthMaxPixels: 12,
    getPath: (d) => d.path,
    getColor: (d) => {
      const isHit =
        highlight &&
        String(d.properties.route_short_name) === String(highlight);
      const rgb = routeColor(d.properties.route_color, d.properties.route_id);
      const alpha = Math.round((options?.opacity ?? (isHit ? 1 : 0.85)) * 255);
      return isHit ? [255, 220, 80, alpha] : [rgb[0], rgb[1], rgb[2], alpha];
    },
    getWidth: (d) => {
      const isHit =
        highlight &&
        String(d.properties.route_short_name) === String(highlight);
      const factor = Number(d.properties.frequency_factor ?? 1);
      const base = isHit ? 7 : 3;
      return base * Math.min(Math.max(factor, 1), 2.5) * (options?.widthScale ?? 1);
    },
    capRounded: true,
    jointRounded: true,
    updateTriggers: {
      getColor: highlight,
      getWidth: highlight,
    },
  });
}

export function createStopLayer(stops: StopFeature[], layerId = "stop-layer"): Layer {
  const data = stops.filter((s) => s.geometry?.coordinates?.length === 2);
  return new ScatterplotLayer({
    id: layerId,
    data,
    pickable: true,
    radiusUnits: "pixels",
    radiusMinPixels: 2,
    radiusMaxPixels: 6,
    getPosition: (d) => d.geometry!.coordinates as [number, number],
    getFillColor: [200, 200, 200, 160],
    getRadius: 3,
  });
}

export function createVehicleLayer(vehicles: Vehicle[], layerId = "vehicle-layer"): Layer {
  const data = sortByStableId(vehicles.filter(isValidVehicle));
  return new ScatterplotLayer({
    id: layerId,
    data,
    pickable: true,
    radiusUnits: "pixels",
    radiusMinPixels: 6,
    radiusMaxPixels: 14,
    getPosition: (d) => [d.longitude, d.latitude],
    getFillColor: (d) => delayColor(d.delay_seconds),
    getRadius: (d) => (d.delay_seconds && d.delay_seconds > 120 ? 10 : 7),
    parameters: OVERLAY_LAYER_PARAMETERS,
    updateTriggers: {
      getFillColor: vehicles.map((v) => v.delay_seconds).join(","),
      getRadius: vehicles.length,
    },
  });
}

export function createScenarioDiffLayers(
  features: ScenarioDiffFeature[],
  mode: "baseline" | "proposed"
): Layer[] {
  const filtered = features.filter((f) => {
    if (mode === "baseline") {
      return f.properties.change_type === "removed" || f.properties.change_type === "unchanged";
    }
    return f.properties.change_type !== "removed";
  });

  const data = filtered
    .filter((f) => f.geometry?.type === "LineString")
    .map((f) => ({
      path: f.geometry!.coordinates as [number, number][],
      change_type: f.properties.change_type,
      frequency_factor: f.properties.frequency_factor ?? 1,
    }))
    .filter((d) => isValidPath(d.path));

  return [
    new PathLayer({
      id: `scenario-diff-${mode}`,
      data,
      pickable: true,
      widthUnits: "pixels",
      getPath: (d) => d.path,
      getColor: (d) => diffColor(d.change_type),
      getWidth: (d) => {
        const base = mode === "proposed" ? 4 : 2;
        return base * (d.frequency_factor > 1 ? d.frequency_factor : 1);
      },
      capRounded: true,
      jointRounded: true,
    }),
  ];
}

interface FrequencyPoint {
  position: [number, number];
  weight: number;
  headway: number;
}

function normalizeFrequency(data: FrequencyResponse): FrequencyPoint[] {
  if (data.grid?.length) {
    return data.grid.map((cell) => ({
      position: [cell.lon, cell.lat],
      weight: cell.weight ?? 1 / Math.max(cell.headway, 1),
      headway: cell.headway,
    }));
  }

  if (data.cells?.length) {
    return data.cells.map((cell) => ({
      position: cell.position,
      weight: cell.trip_count ?? 1 / Math.max(cell.headway_minutes, 1),
      headway: cell.headway_minutes,
    }));
  }

  if (data.features?.length) {
    return data.features.map((feature) => {
      const props = feature.properties ?? {};
      const headway = Number(props.headway ?? props.headway_minutes ?? 30);
      return {
        position: feature.geometry!.coordinates as [number, number],
        weight: 1 / Math.max(headway, 1),
        headway,
      };
    });
  }

  return [];
}

export function createFrequencyLayer(data: FrequencyResponse): Layer | null {
  const points = normalizeFrequency(data).filter(
    (p) => Number.isFinite(p.position[0]) && Number.isFinite(p.position[1])
  );

  if (!points.length) return null;

  return new HexagonLayer<FrequencyPoint>({
    id: "frequency-heatmap",
    data: points,
    pickable: true,
    extruded: false,
    radius: 600,
    coverage: 0.85,
    elevationScale: 0,
    getPosition: (d) => d.position,
    getColorWeight: (d) => 1 / Math.max(d.headway, 1),
    colorAggregation: "MEAN",
    colorRange: [
      [100, 116, 139, 120],
      [59, 130, 246, 160],
      [245, 158, 11, 200],
      [200, 16, 46, 220],
      [200, 16, 46, 255],
    ],
    updateTriggers: {
      getColorWeight: data.hour,
    },
  });
}

export function createScheduledVehicleLayers(
  vehicles: SimVehicle[],
  layerId = "scheduled-vehicle"
): Layer[] {
  const data = sortByStableId(
    vehicles.filter((v) => Number.isFinite(v.latitude) && Number.isFinite(v.longitude))
  );
  if (!data.length) return [];

  return [
    new ScatterplotLayer<SimVehicle>({
      id: `${layerId}-pulse`,
      data,
      pickable: false,
      radiusUnits: "pixels",
      getPosition: (d) => [d.longitude, d.latitude],
      getFillColor: (d) => {
        const rgb = routeColor(d.route_color, d.route_id);
        return [rgb[0], rgb[1], rgb[2], 70];
      },
      getRadius: 14,
      stroked: true,
      getLineColor: (d) => routeColor(d.route_color, d.route_id),
      getLineWidth: 2,
      lineWidthUnits: "pixels",
      parameters: OVERLAY_LAYER_PARAMETERS,
      updateTriggers: {
        getFillColor: data.length,
        getLineColor: data.length,
      },
    }),
    new ScatterplotLayer<SimVehicle>({
      id: layerId,
      data,
      pickable: true,
      radiusUnits: "pixels",
      radiusMinPixels: 5,
      radiusMaxPixels: 10,
      getPosition: (d) => [d.longitude, d.latitude],
      getFillColor: (d) => routeColor(d.route_color, d.route_id),
      getRadius: 7,
      parameters: OVERLAY_LAYER_PARAMETERS,
      updateTriggers: {
        getFillColor: data.length,
        getPosition: data.length,
      },
    }),
  ];
}

export function createVehiclePulseLayer(vehicles: Vehicle[], layerId = "vehicle-pulse"): Layer {
  const data = sortByStableId(vehicles.filter(isValidVehicle));
  return new ScatterplotLayer({
    id: layerId,
    data,
    pickable: false,
    radiusUnits: "pixels",
    getPosition: (d) => [d.longitude, d.latitude],
    getFillColor: (d) => {
      const base = delayColor(d.delay_seconds);
      return [base[0], base[1], base[2], 80];
    },
    getRadius: 16,
    stroked: true,
    getLineColor: (d) => delayColor(d.delay_seconds),
    getLineWidth: 2,
    lineWidthUnits: "pixels",
    parameters: OVERLAY_LAYER_PARAMETERS,
  });
}
