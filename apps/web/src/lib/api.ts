import type {
  FrequencyResponse,
  NetworkSummary,
  RouteCollection,
  RouteFeature,
  Scenario,
  ScenarioDiff,
  StopCollection,
  Vehicle,
  VehicleResponse,
} from "./types";

function apiBase(): string {
  const base = process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "");
  return base ?? "";
}

async function fetchJson<T>(path: string, init?: RequestInit): Promise<T> {
  const url = `${apiBase()}${path}`;
  const res = await fetch(url, {
    ...init,
    headers: {
      Accept: "application/json",
      ...init?.headers,
    },
  });

  if (!res.ok) {
    throw new Error(`API ${path} failed: ${res.status} ${res.statusText}`);
  }

  return res.json() as Promise<T>;
}

function normalizeRoutes(data: RouteCollection | RouteFeature[] | unknown): RouteFeature[] {
  if (Array.isArray(data)) return data;
  if (data && typeof data === "object" && "features" in data) {
    return (data as RouteCollection).features ?? [];
  }
  if (data && typeof data === "object" && "routes" in data) {
    return (data as { routes: RouteFeature[] }).routes ?? [];
  }
  return [];
}

function normalizeVehicles(data: VehicleResponse | Vehicle[] | unknown): Vehicle[] {
  if (Array.isArray(data)) return data as Vehicle[];
  if (!data || typeof data !== "object") return [];

  const payload = data as VehicleResponse;

  if (payload.vehicles?.length) {
    return payload.vehicles.map((v, index) => {
      const raw = v as Vehicle & { lat?: number; lon?: number };
      return {
        id: String(raw.id ?? raw.vehicle_id ?? index),
        route_id: raw.route_id,
        route_short_name: raw.route_short_name,
        latitude: Number(raw.latitude ?? raw.lat ?? 0),
        longitude: Number(raw.longitude ?? raw.lon ?? 0),
        bearing: raw.bearing,
        delay_seconds: raw.delay_seconds,
      };
    });
  }

  if (payload.features?.length) {
    return payload.features.map((feature, index) => {
      const props = feature.properties ?? {};
      const [longitude, latitude] = feature.geometry?.coordinates ?? [0, 0];
      return {
        id: String(props.vehicle_id ?? props.id ?? index),
        route_id: props.route_id as string | undefined,
        route_short_name: props.route_short_name as string | undefined,
        latitude,
        longitude,
        bearing: props.bearing as number | undefined,
        delay_seconds: props.delay_seconds as number | undefined,
      };
    });
  }

  return [];
}

export async function fetchRoutes(scenario?: string): Promise<RouteFeature[]> {
  const params = new URLSearchParams({ format: "geojson" });
  if (scenario && scenario !== "baseline") params.set("scenario", scenario);
  const data = await fetchJson<RouteCollection | RouteFeature[]>(
    `/api/v1/routes?${params.toString()}`
  );
  return normalizeRoutes(data).filter((f) => f.geometry);
}

export async function fetchStops(scenario?: string): Promise<StopCollection["features"]> {
  const params = new URLSearchParams({ format: "geojson" });
  if (scenario && scenario !== "baseline") params.set("scenario", scenario);
  const data = await fetchJson<StopCollection>(
    `/api/v1/stops?${params.toString()}`
  );
  return data.features?.filter((f) => f.geometry) ?? [];
}

export async function fetchVehicles(): Promise<Vehicle[]> {
  const data = await fetchJson<VehicleResponse | Vehicle[]>("/api/v1/live/vehicles");
  return normalizeVehicles(data);
}

export async function fetchScenarios(): Promise<Scenario[]> {
  try {
    const data = await fetchJson<Scenario[] | { scenarios: Scenario[] }>("/api/v1/scenarios");
    if (Array.isArray(data)) return data;
    return data.scenarios ?? [];
  } catch {
    return [];
  }
}

export async function fetchScenarioDiff(scenarioId: string): Promise<ScenarioDiff | null> {
  if (!scenarioId || scenarioId === "baseline") return null;
  try {
    return await fetchJson<ScenarioDiff>(`/api/v1/scenarios/${scenarioId}/diff`);
  } catch {
    return null;
  }
}

export async function fetchFrequency(hour: number): Promise<FrequencyResponse> {
  return fetchJson<FrequencyResponse>(`/api/v1/analyze/frequency?hour=${hour}`);
}

export async function fetchNetworkSummary(scenario?: string): Promise<NetworkSummary | null> {
  const params = new URLSearchParams();
  if (scenario && scenario !== "baseline") params.set("scenario", scenario);
  const query = params.toString();
  try {
    return await fetchJson<NetworkSummary>(
      `/api/v1/network/summary${query ? `?${query}` : ""}`
    );
  } catch {
    return null;
  }
}

export function wsUrl(): string {
  if (process.env.NEXT_PUBLIC_WS_URL) return process.env.NEXT_PUBLIC_WS_URL;
  const api = process.env.NEXT_PUBLIC_API_URL;
  if (api) {
    const parsed = new URL(api);
    parsed.protocol = parsed.protocol === "https:" ? "wss:" : "ws:";
    parsed.pathname = "/ws/events";
    parsed.search = "";
    return parsed.toString();
  }
  return "ws://localhost:8000/ws/events";
}
