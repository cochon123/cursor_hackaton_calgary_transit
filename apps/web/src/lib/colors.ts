import { CT_RED } from "./constants";

const FALLBACK_PALETTE = [
  "#C8102E",
  "#3B82F6",
  "#22C55E",
  "#F59E0B",
  "#A855F7",
  "#06B6D4",
  "#EC4899",
  "#84CC16",
];

export function hashString(value: string): number {
  let hash = 0;
  for (let i = 0; i < value.length; i += 1) {
    hash = (hash << 5) - hash + value.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
}

export function routeColor(routeColor?: string, routeId?: string): [number, number, number] {
  if (routeColor) {
    const hex = routeColor.replace("#", "").padStart(6, "0");
    if (/^[0-9a-fA-F]{6}$/.test(hex)) {
      return [
        parseInt(hex.slice(0, 2), 16),
        parseInt(hex.slice(2, 4), 16),
        parseInt(hex.slice(4, 6), 16),
      ];
    }
  }

  const key = routeId ?? "default";
  const paletteColor = FALLBACK_PALETTE[hashString(key) % FALLBACK_PALETTE.length];
  return hexToRgb(paletteColor);
}

export function hexToRgb(hex: string): [number, number, number] {
  const normalized = hex.replace("#", "");
  return [
    parseInt(normalized.slice(0, 2), 16),
    parseInt(normalized.slice(2, 4), 16),
    parseInt(normalized.slice(4, 6), 16),
  ];
}

export function rgbToRgba(
  rgb: [number, number, number],
  alpha: number
): [number, number, number, number] {
  return [rgb[0], rgb[1], rgb[2], Math.round(alpha * 255)];
}

export function delayColor(delaySeconds?: number): [number, number, number, number] {
  if (delaySeconds === undefined || delaySeconds === null) {
    return [255, 255, 255, 200];
  }
  if (delaySeconds > 300) return [239, 68, 68, 220];
  if (delaySeconds > 120) return [245, 158, 11, 220];
  return [34, 197, 94, 200];
}

export function headwayColor(minutes: number): [number, number, number, number] {
  if (minutes <= 10) return hexToRgba(CT_RED, 0.85);
  if (minutes <= 20) return [245, 158, 11, 200];
  if (minutes <= 40) return [59, 130, 246, 180];
  return [100, 116, 139, 140];
}

function hexToRgba(hex: string, alpha: number): [number, number, number, number] {
  const rgb = hexToRgb(hex);
  return [rgb[0], rgb[1], rgb[2], Math.round(alpha * 255)];
}

export function diffColor(
  changeType: "added" | "removed" | "modified" | "unchanged"
): [number, number, number, number] {
  switch (changeType) {
    case "added":
      return [34, 197, 94, 220];
    case "removed":
      return [239, 68, 68, 180];
    case "modified":
      return [34, 197, 94, 240];
    default:
      return [100, 116, 139, 120];
  }
}
