export const CALGARY_CENTER = {
  longitude: -114.0719,
  latitude: 51.0447,
  zoom: 11,
  pitch: 45,
  bearing: -10,
} as const;

export const CT_RED = "#C8102E";
export const CT_RED_LIGHT = "#E8324A";

export const MAP_STYLE_DARK = {
  version: 8 as const,
  sources: {
    carto: {
      type: "raster" as const,
      tiles: [
        "https://a.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}@2x.png",
        "https://b.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}@2x.png",
        "https://c.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}@2x.png",
      ],
      tileSize: 256,
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>',
    },
  },
  layers: [
    {
      id: "carto-base",
      type: "raster" as const,
      source: "carto",
      minzoom: 0,
      maxzoom: 22,
    },
  ],
};

export const MAP_STYLE_LIGHT = {
  version: 8 as const,
  sources: {
    carto: {
      type: "raster" as const,
      tiles: [
        "https://a.basemaps.cartocdn.com/light_all/{z}/{x}/{y}@2x.png",
        "https://b.basemaps.cartocdn.com/light_all/{z}/{x}/{y}@2x.png",
        "https://c.basemaps.cartocdn.com/light_all/{z}/{x}/{y}@2x.png",
      ],
      tileSize: 256,
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>',
    },
  },
  layers: [
    {
      id: "carto-base",
      type: "raster" as const,
      source: "carto",
      minzoom: 0,
      maxzoom: 22,
    },
  ],
};

/** @deprecated use getMapStyle(theme) */
export const MAP_STYLE = MAP_STYLE_DARK;

export function getMapStyle(theme: "dark" | "light") {
  return theme === "light" ? MAP_STYLE_LIGHT : MAP_STYLE_DARK;
}

export const BASELINE_SCENARIO_ID = "baseline";

export const VEHICLE_POLL_MS = 30_000;
