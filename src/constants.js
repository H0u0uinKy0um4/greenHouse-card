export const CARD_VERSION = "1.0.1";

export const DEFAULT_LAYOUT = ["2223", "2223", "2211"];

export const ZONE_COLORS = [
  { bg: "rgba(56, 189, 248, 0.16)", border: "#38bdf8", pill: "#38bdf8", text: "#bae6fd" },
  { bg: "rgba(52, 211, 153, 0.16)", border: "#34d399", pill: "#34d399", text: "#a7f3d0" },
  { bg: "rgba(251, 191, 36, 0.16)", border: "#fbbf24", pill: "#fbbf24", text: "#fde68a" },
  { bg: "rgba(167, 139, 250, 0.16)", border: "#a78bfa", pill: "#a78bfa", text: "#ddd6fe" },
  { bg: "rgba(244, 114, 182, 0.16)", border: "#f472b6", pill: "#f472b6", text: "#fbcfe8" },
  { bg: "rgba(251, 146, 60, 0.16)", border: "#fb923c", pill: "#fb923c", text: "#fed7aa" },
  { bg: "rgba(45, 212, 191, 0.16)", border: "#2dd4bf", pill: "#2dd4bf", text: "#99f6e4" },
  { bg: "rgba(129, 140, 248, 0.16)", border: "#818cf8", pill: "#818cf8", text: "#c7d2fe" },
];

export function getZoneVisualColor(id) {
  if (!id || id === ".") return null;
  const code = id.charCodeAt(0);
  const idx = code >= 49 && code <= 57 ? code - 49 : code % ZONE_COLORS.length;
  return ZONE_COLORS[Math.abs(idx) % ZONE_COLORS.length];
}
