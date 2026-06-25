/** 3 minutes of schedule time per 1 real second */
export const SCHEDULE_SECONDS_PER_REAL_SECOND = 180;

export const DEFAULT_SIM_START_SEC = 7 * 3600; // 07:00

export interface ScheduleRoute {
  route_id: string;
  route_short: string;
  route_long: string;
  route_color: string;
}

export interface ScheduleTrip {
  id: string;
  route_idx: number;
  shape_idx: number;
  headsign: string;
  start: number;
  end: number;
  wps: [number, number][];
  stops: [number, string][];
}

export interface ScheduleBundle {
  version: number;
  timezone: string;
  routes: ScheduleRoute[];
  shape_ids: string[];
  shapes: [number, number, number][][];
  trips: ScheduleTrip[];
}

export interface SimVehicle {
  id: string;
  trip_id: string;
  route_id: string;
  route_short_name: string;
  route_long_name: string;
  route_color: string;
  headsign: string;
  longitude: number;
  latitude: number;
  bearing: number;
  current_stop: string;
  next_stop: string;
  scheduled_time_sec: number;
}

function apiBase(): string {
  const base = process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "");
  return base ?? "";
}

export async function fetchScheduleBundle(): Promise<ScheduleBundle> {
  const url = `${apiBase()}/api/v1/schedule/bundle.gz`;
  const res = await fetch(url, { headers: { Accept: "application/gzip" } });
  if (!res.ok) {
    throw new Error(`Schedule bundle failed: ${res.status} ${res.statusText}`);
  }

  if (typeof DecompressionStream !== "undefined" && res.body) {
    const stream = res.body.pipeThrough(new DecompressionStream("gzip"));
    const text = await new Response(stream).text();
    return JSON.parse(text) as ScheduleBundle;
  }

  const fallback = await fetch(`${apiBase()}/api/v1/schedule/bundle`);
  if (!fallback.ok) {
    throw new Error(`Schedule bundle failed: ${fallback.status}`);
  }
  return fallback.json() as Promise<ScheduleBundle>;
}

export function formatSimTime(seconds: number): string {
  const total = Math.floor(seconds) % 86400;
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function bearingDeg(lon1: number, lat1: number, lon2: number, lat2: number): number {
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const lat1r = (lat1 * Math.PI) / 180;
  const lat2r = (lat2 * Math.PI) / 180;
  const y = Math.sin(dLon) * Math.cos(lat2r);
  const x =
    Math.cos(lat1r) * Math.sin(lat2r) -
    Math.sin(lat1r) * Math.cos(lat2r) * Math.cos(dLon);
  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
}

function positionOnShape(
  shape: [number, number, number][],
  distKm: number
): { lon: number; lat: number; bearing: number } | null {
  if (!shape.length) return null;

  if (distKm <= shape[0][2]) {
    const next = shape[1] ?? shape[0];
    return {
      lon: shape[0][0],
      lat: shape[0][1],
      bearing: bearingDeg(shape[0][0], shape[0][1], next[0], next[1]),
    };
  }

  const last = shape[shape.length - 1];
  if (distKm >= last[2]) {
    const prev = shape[shape.length - 2] ?? last;
    return {
      lon: last[0],
      lat: last[1],
      bearing: bearingDeg(prev[0], prev[1], last[0], last[1]),
    };
  }

  for (let i = 0; i < shape.length - 1; i++) {
    const a = shape[i];
    const b = shape[i + 1];
    if (distKm >= a[2] && distKm <= b[2]) {
      const span = b[2] - a[2];
      const t = span > 0 ? (distKm - a[2]) / span : 0;
      const lon = a[0] + (b[0] - a[0]) * t;
      const lat = a[1] + (b[1] - a[1]) * t;
      return { lon, lat, bearing: bearingDeg(a[0], a[1], b[0], b[1]) };
    }
  }

  return { lon: last[0], lat: last[1], bearing: 0 };
}

function stopContext(trip: ScheduleTrip, t: number): { current: string; next: string } {
  let current = "";
  let next = "";
  for (const [sec, name] of trip.stops) {
    if (sec <= t) current = name;
    if (sec > t && !next) next = name;
  }
  if (!next && trip.stops.length) {
    next = trip.stops[trip.stops.length - 1][1];
  }
  return { current, next };
}

function tripPosition(
  trip: ScheduleTrip,
  shape: [number, number, number][],
  t: number
): SimVehicle | null {
  if (t < trip.start || t > trip.end) return null;

  const wps = trip.wps;
  let seg = 0;
  while (seg < wps.length - 1 && wps[seg + 1][0] <= t) seg++;

  const w0 = wps[seg];
  const w1 = wps[seg + 1] ?? w0;
  const span = w1[0] - w0[0];
  const frac = span > 0 ? (t - w0[0]) / span : 0;
  const distKm = (w0[1] + (w1[1] - w0[1]) * frac) / 1000;

  const pos = positionOnShape(shape, distKm);
  if (!pos) return null;

  const stops = stopContext(trip, t);

  return {
    id: trip.id,
    trip_id: trip.id,
    route_id: "",
    route_short_name: "",
    route_long_name: "",
    route_color: "",
    headsign: trip.headsign,
    longitude: pos.lon,
    latitude: pos.lat,
    bearing: pos.bearing,
    current_stop: stops.current,
    next_stop: stops.next,
    scheduled_time_sec: t,
  };
}

export class ScheduleIndex {
  private tripsByStart: ScheduleTrip[];
  private active: ScheduleTrip[] = [];
  private nextStartIdx = 0;
  private lastTime = -1;

  constructor(
    public bundle: ScheduleBundle,
    public shapes: [number, number, number][][] = bundle.shapes
  ) {
    this.tripsByStart = [...bundle.trips].sort((a, b) => a.start - b.start);
  }

  private resetSweep(): void {
    this.active = [];
    this.nextStartIdx = 0;
    this.lastTime = -1;
  }

  /** Reset active-trip sweep when simulation clock wraps or jumps backward. */
  rewind(): void {
    this.resetSweep();
  }

  getPositionsAt(t: number): SimVehicle[] {
    if (t < this.lastTime) {
      this.resetSweep();
    }

    while (
      this.nextStartIdx < this.tripsByStart.length &&
      this.tripsByStart[this.nextStartIdx].start <= t
    ) {
      this.active.push(this.tripsByStart[this.nextStartIdx]);
      this.nextStartIdx++;
    }

    if (this.active.length) {
      this.active = this.active.filter((trip) => trip.end >= t);
    }

    this.lastTime = t;

    const out: SimVehicle[] = [];
    for (const trip of this.active) {
      const shape = this.shapes[trip.shape_idx];
      const vehicle = tripPosition(trip, shape, t);
      if (!vehicle) continue;

      const route = this.bundle.routes[trip.route_idx];
      vehicle.route_id = route.route_id;
      vehicle.route_short_name = route.route_short;
      vehicle.route_long_name = route.route_long;
      vehicle.route_color = route.route_color;
      out.push(vehicle);
    }
    return out;
  }
}
