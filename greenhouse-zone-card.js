/**
 * Greenhouse Zone Card (bundled for HACS)
 * Source files live in ./src/ — run `npm run build` after editing.
 */
/* --- src/constants.js --- */
const CARD_VERSION = "1.0.5";

const DEFAULT_LAYOUT = ["2223", "2223", "2211"];

const ZONE_COLORS = [
  { bg: "rgba(56, 189, 248, 0.16)", border: "#38bdf8", pill: "#38bdf8", text: "#bae6fd" },
  { bg: "rgba(52, 211, 153, 0.16)", border: "#34d399", pill: "#34d399", text: "#a7f3d0" },
  { bg: "rgba(251, 191, 36, 0.16)", border: "#fbbf24", pill: "#fbbf24", text: "#fde68a" },
  { bg: "rgba(167, 139, 250, 0.16)", border: "#a78bfa", pill: "#a78bfa", text: "#ddd6fe" },
  { bg: "rgba(244, 114, 182, 0.16)", border: "#f472b6", pill: "#f472b6", text: "#fbcfe8" },
  { bg: "rgba(251, 146, 60, 0.16)", border: "#fb923c", pill: "#fb923c", text: "#fed7aa" },
  { bg: "rgba(45, 212, 191, 0.16)", border: "#2dd4bf", pill: "#2dd4bf", text: "#99f6e4" },
  { bg: "rgba(129, 140, 248, 0.16)", border: "#818cf8", pill: "#818cf8", text: "#c7d2fe" },
];

function getZoneVisualColor(id) {
  if (!id || id === ".") return null;
  const code = id.charCodeAt(0);
  const idx = code >= 49 && code <= 57 ? code - 49 : code % ZONE_COLORS.length;
  return ZONE_COLORS[Math.abs(idx) % ZONE_COLORS.length];
}

/* --- src/localize.js --- */
const TRANSLATIONS = {
  en: {
    soil_moisture: "Soil Moisture",
    status_dry: "DRY",
    status_optimal: "OPTIMAL",
    status_wet: "WET",
    status_unknown: "UNKNOWN",
    disconnected_islands: "Disconnected islands detected for Zone {zones}. Use \"Split IDs\" in the visual editor.",
    disconnected_islands_editor: "Zone {zones} has disconnected islands. Each sensor zone should be one continuous area.",
    split_ids: "Split IDs",
    grid_layout: "Grid Layout",
    zone_sensors: "Zone Sensors",
    remove_row: "Remove Row",
    add_row: "Add Row",
    remove_column: "Remove Column",
    add_column: "Add Column",
    row: "Row",
    col: "Col",
    brush_zone: "Brush: Zone {id}",
    add_next_zone_id: "Add next Zone ID",
    remove_zone: "Remove Zone {id}",
    select_zone_to_remove: "Select a zone to remove",
    walkway_empty: "Walkway / Empty Space (.)",
    path: "Path",
    paint_zone_hint: "Paint at least one zone in the grid above to map sensors.",
    grid_hint: "Drag or click · Alt freehand",
    zone_name: "Zone {id} name",
    zone_entity: "Zone {id} sensor entity",
    zone_fallback: "Zone {id}",
    card_title: "Card Title",
    temperature_sensor: "Greenhouse Temperature Sensor",
    dry_threshold: "Dry threshold (%)",
    wet_threshold: "Wet threshold (%)",
  },
  cs: {
    soil_moisture: "Vlhkost půdy",
    status_dry: "SUCHO",
    status_optimal: "OPTIMÁLNÍ",
    status_wet: "MOKRO",
    status_unknown: "NEZNÁMÉ",
    disconnected_islands: "Zjištěny oddělené ostrovy u zóny {zones}. Použijte „Rozdělit ID“ ve vizuálním editoru.",
    disconnected_islands_editor: "Zóna {zones} má oddělené ostrovy. Každá zóna senzoru by měla tvořit jednu souvislou oblast.",
    split_ids: "Rozdělit ID",
    grid_layout: "Rozložení mřížky",
    zone_sensors: "Senzory zón",
    remove_row: "Odebrat řádek",
    add_row: "Přidat řádek",
    remove_column: "Odebrat sloupec",
    add_column: "Přidat sloupec",
    row: "Řádek",
    col: "Sloupec",
    brush_zone: "Štětec: Zóna {id}",
    add_next_zone_id: "Přidat další ID zóny",
    remove_zone: "Odstranit zónu {id}",
    select_zone_to_remove: "Vyberte zónu k odstranění",
    walkway_empty: "Cesta / prázdné místo (.)",
    path: "Cesta",
    paint_zone_hint: "Nakreslete do mřížky alespoň jednu zónu pro přiřazení senzorů.",
    grid_hint: "Táhněte nebo klikněte · Alt pro volné kreslení",
    zone_name: "Název zóny {id}",
    zone_entity: "Senzor zóny {id}",
    zone_fallback: "Zóna {id}",
    card_title: "Název karty",
    temperature_sensor: "Senzor teploty ve skleníku",
    dry_threshold: "Práh sucha (%)",
    wet_threshold: "Práh mokra (%)",
  },
};

function getLang(hass) {
  const raw = (hass?.locale?.language || hass?.language || "en").toLowerCase();
  if (raw.startsWith("cs")) return "cs";
  return "en";
}

function localize(hass, key, vars = {}) {
  const lang = getLang(hass);
  const dict = TRANSLATIONS[lang] || TRANSLATIONS.en;
  let str = dict[key] ?? TRANSLATIONS.en[key] ?? key;
  for (const [k, v] of Object.entries(vars)) {
    str = str.replaceAll(`{${k}}`, String(v));
  }
  return str;
}

/* --- src/grid-utils.js --- */
function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function normalizeLayoutLines(layout) {
  let rawLines;
  if (Array.isArray(layout)) {
    rawLines = layout.map((l) => String(l).replace(/\s+/g, "")).filter((l) => l.length > 0);
  } else if (typeof layout === "string") {
    rawLines = layout
      .split(/\r?\n/)
      .map((l) => l.replace(/\s+/g, ""))
      .filter((l) => l.length > 0);
  } else {
    rawLines = DEFAULT_LAYOUT;
  }

  if (rawLines.length === 0) {
    return { numRows: 1, numCols: 1, matrix: [["."]] };
  }

  const numRows = rawLines.length;
  const numCols = Math.max(...rawLines.map((r) => r.length));
  const matrix = rawLines.map((row) => {
    const chars = row.split("");
    while (chars.length < numCols) chars.push(".");
    return chars;
  });

  return { numRows, numCols, matrix };
}

function findBestLabelRect(cellsSet, numRows, numCols) {
  let best = null;
  let bestScore = -1;

  for (let r1 = 0; r1 < numRows; r1++) {
    for (let c1 = 0; c1 < numCols; c1++) {
      if (!cellsSet.has(`${r1},${c1}`)) continue;
      let maxC = numCols - 1;
      for (let r2 = r1; r2 < numRows; r2++) {
        if (!cellsSet.has(`${r2},${c1}`)) break;
        for (let c2 = c1; c2 <= maxC; c2++) {
          if (!cellsSet.has(`${r2},${c2}`)) {
            maxC = c2 - 1;
            break;
          }
          const h = r2 - r1 + 1;
          const w = c2 - c1 + 1;
          const area = w * h;
          const score = area * 10 + w * 2 - r1 * 0.1 - c1 * 0.1;
          if (score > bestScore) {
            bestScore = score;
            best = { minR: r1, maxR: r2, minC: c1, maxC: c2 };
          }
        }
      }
    }
  }
  return best;
}

function parsePolyominoes(matrix) {
  const numRows = matrix.length;
  const numCols = matrix[0].length;
  const zones = {};
  const disconnectedIds = new Set();

  for (let r = 0; r < numRows; r++) {
    for (let c = 0; c < numCols; c++) {
      const id = matrix[r][c];
      if (id === ".") continue;
      if (!zones[id]) {
        zones[id] = { id, cells: [], cellSet: new Set() };
      }
      zones[id].cells.push([r, c]);
      zones[id].cellSet.add(`${r},${c}`);
    }
  }

  for (const [id, z] of Object.entries(zones)) {
    const visited = new Set();
    let components = 0;

    for (const [sr, sc] of z.cells) {
      const startKey = `${sr},${sc}`;
      if (visited.has(startKey)) continue;
      components++;
      const queue = [[sr, sc]];
      visited.add(startKey);

      while (queue.length > 0) {
        const [r, c] = queue.shift();
        const neighbors = [
          [r - 1, c],
          [r + 1, c],
          [r, c - 1],
          [r, c + 1],
        ];
        for (const [nr, nc] of neighbors) {
          const nKey = `${nr},${nc}`;
          if (z.cellSet.has(nKey) && !visited.has(nKey)) {
            visited.add(nKey);
            queue.push([nr, nc]);
          }
        }
      }
    }

    z.isConnected = components === 1;
    if (!z.isConnected) disconnectedIds.add(id);
    z.labelRect = findBestLabelRect(z.cellSet, numRows, numCols);
  }

  return { zones, disconnectedIds };
}

function getMoistureStyle(val, dryThreshold, wetThreshold) {
  if (val === null || Number.isNaN(val)) {
    return {
      bg: "rgba(148, 163, 184, 0.10)",
      border: "#64748b",
      gradient: "linear-gradient(180deg, rgba(100,116,139,0.22) 0%, rgba(30,41,59,0.12) 100%)",
      bar: "#94a3b8",
      pillBg: "#475569",
      status: "UNKNOWN",
    };
  }
  if (val < dryThreshold) {
    return {
      bg: "rgba(217, 119, 6, 0.22)",
      border: "#f59e0b",
      gradient: "linear-gradient(180deg, rgba(217,119,6,0.32) 0%, rgba(120,53,15,0.14) 100%)",
      bar: "#f59e0b",
      pillBg: "#b45309",
      status: "DRY",
    };
  }
  if (val > wetThreshold) {
    return {
      bg: "rgba(59, 130, 246, 0.24)",
      border: "#3b82f6",
      gradient: "linear-gradient(180deg, rgba(37,99,235,0.32) 0%, rgba(30,58,138,0.14) 100%)",
      bar: "#3b82f6",
      pillBg: "#2563eb",
      status: "WET",
    };
  }
  return {
    bg: "rgba(34, 197, 94, 0.20)",
    border: "#22c55e",
    gradient: "linear-gradient(180deg, rgba(22,163,74,0.32) 0%, rgba(20,83,45,0.14) 100%)",
    bar: "#22c55e",
    pillBg: "#16a34a",
    status: "OPTIMAL",
  };
}

/* --- src/editor-styles.js --- */
const EDITOR_STYLES = `
  :host {
    display: block;
    color: var(--primary-text-color);
  }
  .mono {
    font-family: var(--code-font-family, 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace);
  }
  .editor-root {
    display: flex;
    flex-direction: column;
    gap: 20px;
  }
  .section {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  .section-header {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }
  .section-title {
    font-size: 14px;
    font-weight: 500;
    margin: 0;
    color: var(--primary-text-color);
  }
  .dim-badge {
    font-size: 12px;
    padding: 2px 8px;
    border-radius: 12px;
    background: var(--secondary-background-color);
    color: var(--secondary-text-color);
  }
  .steppers {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .stepper-group {
    display: inline-flex;
    align-items: center;
    border-radius: 8px;
    background: var(--secondary-background-color);
    border: 1px solid var(--divider-color);
    padding: 2px;
    font-size: 12px;
  }
  .stepper-btn {
    width: 26px;
    height: 26px;
    border: none;
    background: transparent;
    color: var(--primary-text-color);
    border-radius: 6px;
    cursor: pointer;
    font-weight: 600;
  }
  .stepper-btn:hover {
    background: var(--divider-color);
  }
  .stepper-label {
    padding: 0 6px;
    color: var(--secondary-text-color);
    user-select: none;
  }
  .brush-bar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    background: var(--secondary-background-color);
    padding: 8px 12px;
    border-radius: var(--ha-card-border-radius, 12px);
    border: 1px solid var(--divider-color);
  }
  .brush-palette {
    display: flex;
    align-items: center;
    gap: 6px;
    flex-wrap: wrap;
  }
  .brush-btn {
    width: 28px;
    height: 28px;
    border-radius: 8px;
    border: 1px solid var(--divider-color);
    background: var(--card-background-color, transparent);
    font-size: 12px;
    font-weight: 600;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    color: var(--primary-text-color);
  }
  .path-btn {
    height: 28px;
    padding: 0 10px;
    border-radius: 8px;
    font-size: 12px;
    font-weight: 500;
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    gap: 4px;
  }
  .hint {
    font-size: 12px;
    color: var(--secondary-text-color);
  }
  .blueprint-surface {
    background: var(--secondary-background-color);
    border-radius: var(--ha-card-border-radius, 12px);
    border: 1px solid var(--divider-color);
    padding: 14px;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .paint-grid {
    display: grid;
    width: 100%;
    max-width: 300px;
    gap: 4px;
  }
  .paint-cell {
    aspect-ratio: 1 / 1;
    min-height: 40px;
    max-height: 60px;
    display: flex;
    align-items: center;
    justify-content: center;
    user-select: none;
    touch-action: none;
    cursor: crosshair;
    box-sizing: border-box;
    font-size: 12px;
    font-weight: 600;
  }
  .paint-cell:hover {
    filter: brightness(1.15);
  }
  .zones-list {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  .zone-row {
    display: flex;
    align-items: flex-start;
    gap: 10px;
    padding: 10px 12px;
    border-radius: var(--ha-card-border-radius, 12px);
    border: 1px solid var(--divider-color);
    background: var(--card-background-color, transparent);
  }
  .zone-badge {
    font-size: 12px;
    font-weight: 700;
    width: 26px;
    height: 26px;
    margin-top: 12px;
    border-radius: 6px;
    display: flex;
    align-items: center;
    justify-content: center;
    border: 1px solid;
    flex-shrink: 0;
  }
  .zone-form {
    flex: 1;
    min-width: 0;
  }
  .zone-remove-btn {
    width: 28px;
    height: 28px;
    margin-top: 11px;
    border: none;
    background: transparent;
    color: var(--secondary-text-color);
    border-radius: 6px;
    cursor: pointer;
    font-size: 16px;
    line-height: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }
  .zone-remove-btn:hover {
    background: rgba(239, 68, 68, 0.15);
    color: var(--error-color, #ef4444);
  }
`;

/* --- src/greenhouse-zone-card.js --- */
class GreenhouseZoneCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._config = null;
    this._hass = null;
    this._lastEntitySnapshot = "";
  }

  static getConfigElement() {
    return document.createElement("greenhouse-zone-card-editor");
  }

  static getStubConfig() {
    return {
      title: "Greenhouse",
      temperature_entity: "",
      dry_threshold: 30,
      wet_threshold: 75,
      layout: [...DEFAULT_LAYOUT],
      zones: {
        "1": { name: "Zone 1", entity: "" },
        "2": { name: "Zone 2", entity: "" },
        "3": { name: "Zone 3", entity: "" },
      },
    };
  }

  setConfig(config) {
    if (!config) {
      throw new Error("Invalid configuration");
    }
    this._config = {
      title: config.title !== undefined ? config.title : "Greenhouse",
      temperature_entity: config.temperature_entity || "",
      dry_threshold: Number.isFinite(Number(config.dry_threshold)) ? Number(config.dry_threshold) : 30,
      wet_threshold: Number.isFinite(Number(config.wet_threshold)) ? Number(config.wet_threshold) : 75,
      layout: Array.isArray(config.layout) || typeof config.layout === "string"
        ? config.layout
        : [...DEFAULT_LAYOUT],
      zones: config.zones && typeof config.zones === "object" ? config.zones : {},
    };
    this._lastEntitySnapshot = "";
    this._render();
  }

  set hass(hass) {
    this._hass = hass;
    if (!this._config) return;

    const snapshot = this._computeEntitySnapshot();
    if (snapshot !== this._lastEntitySnapshot) {
      this._lastEntitySnapshot = snapshot;
      this._render();
    }
  }

  _computeEntitySnapshot() {
    if (!this._hass || !this._config) return "";
    const entities = [];
    const lang = this._hass?.locale?.language || this._hass?.language || "en";
    if (this._config.temperature_entity) {
      entities.push(this._config.temperature_entity);
    }
    for (const z of Object.values(this._config.zones)) {
      if (z && z.entity) entities.push(z.entity);
    }
    const entitySnap = entities
      .map((eid) => {
        const st = this._hass.states[eid];
        return st ? `${eid}:${st.state}:${st.attributes?.unit_of_measurement || ""}` : `${eid}:missing`;
      })
      .join("|");
    return `${lang}::${entitySnap}`;
  }

  getCardSize() {
    if (!this._config) return 4;
    const { numRows } = normalizeLayoutLines(this._config.layout);
    return Math.max(2, numRows + 2);
  }

  getGridOptions() {
    return {
      rows: 4,
      columns: 6,
      min_rows: 3,
      min_columns: 4,
    };
  }

  _fireMoreInfo(entityId) {
    if (!entityId) return;
    this.dispatchEvent(
      new CustomEvent("hass-more-info", {
        bubbles: true,
        composed: true,
        detail: { entityId },
      })
    );
  }

  _getTempReadout() {
    const eid = this._config.temperature_entity;
    if (!eid) return "";
    const stateObj = this._hass?.states?.[eid];
    if (!stateObj || stateObj.state === "unavailable" || stateObj.state === "unknown") {
      return "—";
    }
    const unit = stateObj.attributes?.unit_of_measurement || "°C";
    return `${stateObj.state} ${unit}`.trim();
  }

  _getZoneState(id) {
    const zCfg = this._config.zones?.[id] || {};
    const name = zCfg.name || localize(this._hass, "zone_fallback", { id });
    const entity = zCfg.entity || "";
    const icon = zCfg.icon || "";
    const stateObj = entity ? this._hass?.states?.[entity] : null;

    let numericVal = null;
    let displayVal = "—";
    let displayNumber = "—";
    let displayUnit = "";

    if (stateObj && stateObj.state !== "unavailable" && stateObj.state !== "unknown") {
      const parsed = parseFloat(stateObj.state);
      if (!Number.isNaN(parsed)) {
        numericVal = parsed;
        const unit = stateObj.attributes?.unit_of_measurement || "%";
        displayNumber = `${Math.round(parsed)}`;
        displayUnit = unit;
        displayVal = `${Math.round(parsed)}${unit}`;
      } else {
        displayVal = stateObj.state;
        displayNumber = stateObj.state;
      }
    }

    return { name, entity, icon, numericVal, displayVal, displayNumber, displayUnit };
  }

  _render() {
    if (!this._config) return;

    const { numRows, numCols, matrix } = normalizeLayoutLines(this._config.layout);
    const { zones, disconnectedIds } = parsePolyominoes(matrix);
    const tempText = this._getTempReadout();
    const title = this._config.title || "";

    this.shadowRoot.innerHTML = `
      <style>
        :host {
          display: block;
          font-family: var(--paper-font-body1_-_font-family, 'Inter', -apple-system, BlinkMacSystemFont, sans-serif);
          --ghc-surface: var(--ha-card-background, #16171a);
          --ghc-border: rgba(255, 255, 255, 0.08);
          --ghc-text: #f8fafc;
          --ghc-text-muted: rgba(255, 255, 255, 0.56);
        }
        ha-card {
          padding: 18px 20px;
          box-sizing: border-box;
          background: var(--ghc-surface);
          border: 1px solid var(--ghc-border);
          border-radius: 16px;
          box-shadow: none;
          overflow: hidden;
        }
        .card-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          margin-bottom: 16px;
          min-width: 0;
        }
        .card-title-wrap {
          display: flex;
          align-items: center;
          gap: 10px;
          min-width: 0;
        }
        .title-icon {
          color: #86efac;
          --mdc-icon-size: 20px;
          flex-shrink: 0;
          display: inline-flex;
          align-items: center;
          justify-content: center;
        }
        .card-title {
          font-size: 19px;
          font-weight: 600;
          color: var(--ghc-text);
          line-height: 1.2;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
          letter-spacing: -0.01em;
        }
        .card-temp {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          padding: 5px 12px;
          border-radius: 999px;
          background: rgba(255, 255, 255, 0.04);
          border: 1px solid rgba(255, 255, 255, 0.12);
          color: #f8fafc;
          font-size: 14px;
          font-weight: 600;
          line-height: 1;
          cursor: pointer;
          flex-shrink: 0;
          font-variant-numeric: tabular-nums;
          white-space: nowrap;
        }
        .card-temp:hover {
          background: rgba(255, 255, 255, 0.08);
          border-color: rgba(255, 255, 255, 0.2);
        }
        .temp-icon {
          color: #f59e0b;
          --mdc-icon-size: 16px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
        }
        .gh-outline {
          border: 1px solid var(--ghc-border);
          border-radius: 14px;
          padding: 12px;
          background: rgba(0, 0, 0, 0.22);
        }
        .preview-grid {
          display: grid;
          grid-template-columns: repeat(${numCols}, minmax(0, 1fr));
          grid-template-rows: repeat(${numRows}, minmax(132px, auto));
          gap: 0;
          min-width: 0;
        }
        .gh-cell {
          min-height: 132px;
          box-sizing: border-box;
          transition: filter 0.15s ease, border-color 0.2s ease;
          min-width: 0;
        }
        .gh-cell.interactive {
          cursor: pointer;
        }
        .gh-cell.interactive:hover {
          filter: brightness(1.08);
        }
        .gh-zone-label {
          pointer-events: none;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          gap: 10px;
          padding: 16px 18px;
          box-sizing: border-box;
          z-index: 2;
          min-width: 0;
          overflow: hidden;
        }
        .zone-top {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 10px;
          min-width: 0;
        }
        .zone-name-wrap {
          display: flex;
          align-items: center;
          gap: 8px;
          min-width: 0;
          flex: 1;
        }
        .zone-icon {
          --mdc-icon-size: 16px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          opacity: 0.95;
        }
        .zone-name {
          font-size: 14px;
          font-weight: 500;
          color: #f1f5f9;
          line-height: 1.25;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
          min-width: 0;
        }
        .zone-status {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          padding: 3px 9px;
          border-radius: 999px;
          font-size: 10px;
          font-weight: 700;
          letter-spacing: 0.04em;
          text-transform: uppercase;
          color: #ffffff;
          line-height: 1.2;
          flex-shrink: 0;
          white-space: nowrap;
          box-shadow: inset 0 0 0 1px rgba(255,255,255,0.12);
        }
        .zone-mid {
          display: flex;
          flex-direction: column;
          gap: 8px;
          min-width: 0;
        }
        .zone-value {
          display: flex;
          align-items: baseline;
          gap: 2px;
          color: var(--ghc-text);
          font-variant-numeric: tabular-nums;
          line-height: 1;
          white-space: nowrap;
        }
        .zone-value-num {
          font-size: 32px;
          font-weight: 700;
          letter-spacing: -0.03em;
        }
        .zone-value-unit {
          font-size: 18px;
          font-weight: 500;
          color: rgba(255,255,255,0.72);
          margin-left: 1px;
        }
        .zone-value-plain {
          font-size: 24px;
          font-weight: 700;
          letter-spacing: -0.02em;
        }
        .zone-bar-track {
          width: 100%;
          height: 6px;
          border-radius: 999px;
          background: rgba(255, 255, 255, 0.08);
          overflow: hidden;
          position: relative;
        }
        .zone-bar-fill {
          height: 100%;
          border-radius: 999px;
          min-width: 0;
          transition: width 0.25s ease;
          box-shadow: 0 0 10px rgba(255,255,255,0.08);
        }
        .zone-subtitle {
          font-size: 11px;
          color: rgba(255, 255, 255, 0.5);
          line-height: 1.2;
        }
        .error-footer {
          font-size: 11px;
          color: #f59e0b;
          margin: 10px 0 0 0;
        }
      </style>
      <ha-card>
        ${
          title || tempText
            ? `<div class="card-header">
                <div class="card-title-wrap">
                  <ha-icon class="title-icon" icon="mdi:greenhouse"></ha-icon>
                  <span class="card-title">${escapeHtml(title || "")}</span>
                </div>
                ${
                  tempText
                    ? `<div class="card-temp" id="temp-readout" title="${escapeHtml(this._config.temperature_entity)}">
                        <ha-icon class="temp-icon" icon="mdi:thermometer"></ha-icon>
                        <span>${escapeHtml(tempText)}</span>
                      </div>`
                    : ""
                }
              </div>`
            : ""
        }
        <div class="gh-outline">
          <div class="preview-grid" id="preview-grid"></div>
        </div>
        ${
          disconnectedIds.size > 0
            ? `<p class="error-footer">${escapeHtml(
                localize(this._hass, "disconnected_islands", {
                  zones: Array.from(disconnectedIds).join(", "),
                })
              )}</p>`
            : ""
        }
      </ha-card>
    `;

    const tempEl = this.shadowRoot.getElementById("temp-readout");
    if (tempEl && this._config.temperature_entity) {
      tempEl.addEventListener("click", () => this._fireMoreInfo(this._config.temperature_entity));
    }

    const previewEl = this.shadowRoot.getElementById("preview-grid");

    for (let r = 0; r < numRows; r++) {
      for (let c = 0; c < numCols; c++) {
        const id = matrix[r][c];
        const cell = document.createElement("div");
        cell.className = "gh-cell";
        cell.style.gridRow = `${r + 1} / ${r + 2}`;
        cell.style.gridColumn = `${c + 1} / ${c + 2}`;

        if (id === ".") {
          cell.style.margin = "5px";
          cell.style.borderRadius = "10px";
          cell.style.border = "1px dashed rgba(255,255,255,0.08)";
          cell.style.background = "rgba(255,255,255,0.01)";
          cell.style.minHeight = "0";
        } else {
          const zState = this._getZoneState(id);
          const mStyle = getMoistureStyle(
            zState.numericVal,
            this._config.dry_threshold,
            this._config.wet_threshold
          );
          const isIslandError = disconnectedIds.has(id);
          const borderColor = isIslandError ? "#f59e0b" : mStyle.border;

          const sameTop = r > 0 && matrix[r - 1][c] === id;
          const sameBottom = r < numRows - 1 && matrix[r + 1][c] === id;
          const sameLeft = c > 0 && matrix[r][c - 1] === id;
          const sameRight = c < numCols - 1 && matrix[r][c + 1] === id;

          cell.style.background = mStyle.gradient;
          cell.style.borderStyle = isIslandError ? "dashed" : "solid";
          cell.style.borderColor = borderColor;

          cell.style.borderTopWidth = sameTop ? "0px" : "1px";
          cell.style.borderBottomWidth = sameBottom ? "0px" : "1px";
          cell.style.borderLeftWidth = sameLeft ? "0px" : "1px";
          cell.style.borderRightWidth = sameRight ? "0px" : "1px";

          cell.style.marginTop = sameTop ? "0px" : "5px";
          cell.style.marginBottom = sameBottom ? "0px" : "5px";
          cell.style.marginLeft = sameLeft ? "0px" : "5px";
          cell.style.marginRight = sameRight ? "0px" : "5px";

          const tl = !sameTop && !sameLeft ? "12px" : "0px";
          const tr = !sameTop && !sameRight ? "12px" : "0px";
          const bl = !sameBottom && !sameLeft ? "12px" : "0px";
          const br = !sameBottom && !sameRight ? "12px" : "0px";
          cell.style.borderRadius = `${tl} ${tr} ${br} ${bl}`;

          if (zState.entity) {
            cell.classList.add("interactive");
            cell.title = `${zState.name} (${zState.entity})`;
            cell.addEventListener("click", () => this._fireMoreInfo(zState.entity));
          }
        }

        previewEl.appendChild(cell);
      }
    }

    for (const [id, zPoly] of Object.entries(zones)) {
      if (!zPoly.labelRect) continue;
      const zState = this._getZoneState(id);
      const rect = zPoly.labelRect;
      const mStyle = getMoistureStyle(
        zState.numericVal,
        this._config.dry_threshold,
        this._config.wet_threshold
      );
      const pct = zState.numericVal === null || Number.isNaN(zState.numericVal)
        ? 0
        : Math.max(0, Math.min(100, zState.numericVal));
      const hasNumeric = zState.numericVal !== null && !Number.isNaN(zState.numericVal);

      const overlay = document.createElement("div");
      overlay.className = "gh-zone-label";
      overlay.style.gridRow = `${rect.minR + 1} / ${rect.maxR + 2}`;
      overlay.style.gridColumn = `${rect.minC + 1} / ${rect.maxC + 2}`;

      const iconHtml = zState.icon
        ? `<ha-icon class="zone-icon" icon="${escapeHtml(zState.icon)}" style="color:${escapeHtml(mStyle.bar)}"></ha-icon>`
        : "";

      const valueHtml = hasNumeric
        ? `<span class="zone-value-num">${escapeHtml(zState.displayNumber)}</span><span class="zone-value-unit">${escapeHtml(zState.displayUnit)}</span>`
        : `<span class="zone-value-plain">${escapeHtml(zState.displayVal)}</span>`;

      const statusLabel = localize(this._hass, `status_${String(mStyle.status).toLowerCase()}`);

      overlay.innerHTML = `
        <div class="zone-top">
          <div class="zone-name-wrap">
            ${iconHtml}
            <span class="zone-name" title="${escapeHtml(zState.name)}">${escapeHtml(zState.name)}</span>
          </div>
          <span class="zone-status" style="background:${escapeHtml(mStyle.pillBg)};">${escapeHtml(statusLabel)}</span>
        </div>
        <div class="zone-mid">
          <div class="zone-value">${valueHtml}</div>
          <div class="zone-bar-track" aria-hidden="true">
            <div class="zone-bar-fill" style="width:${pct}%;background:${escapeHtml(mStyle.bar)};"></div>
          </div>
          <div class="zone-subtitle">${escapeHtml(localize(this._hass, "soil_moisture"))}</div>
        </div>
      `;
      previewEl.appendChild(overlay);
    }
  }
}

/* --- src/greenhouse-zone-card-editor.js --- */
const GENERAL_SCHEMA = [
  { name: "title", selector: { text: {} } },
  { name: "temperature_entity", selector: { entity: { domain: "sensor" } } },
  {
    type: "grid",
    name: "",
    schema: [
      {
        name: "dry_threshold",
        selector: { number: { min: 0, max: 100, mode: "box", unit_of_measurement: "%" } },
      },
      {
        name: "wet_threshold",
        selector: { number: { min: 0, max: 100, mode: "box", unit_of_measurement: "%" } },
      },
    ],
  },
];

const GENERAL_LABEL_KEYS = {
  title: "card_title",
  temperature_entity: "temperature_sensor",
  dry_threshold: "dry_threshold",
  wet_threshold: "wet_threshold",
};

const ZONE_SCHEMA = [
  {
    type: "grid",
    name: "",
    schema: [
      { name: "name", selector: { text: {} } },
      { name: "entity", selector: { entity: { domain: "sensor" } } },
    ],
  },
];

const ZONE_LABEL_KEYS = {
  name: "zone_name",
  entity: "zone_entity",
};

class GreenhouseZoneCardEditor extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._config = null;
    this._hass = null;
    this._initialized = false;
    this._lastLang = "en";

    this._activeBrush = "1";
    this._extraBrushes = ["1", "2", "3", "4"];
    this._isDragging = false;
    this._freehandMode = false;
    this._dragStart = null;
    this._dragCurrent = null;
    this._lastZoneKey = "";

    this._onPointerUp = this._commitDragSelection.bind(this);
    this._onKeyDown = this._handleKeyDown.bind(this);
  }

  connectedCallback() {
    window.addEventListener("pointerup", this._onPointerUp);
    window.addEventListener("keydown", this._onKeyDown);
  }

  disconnectedCallback() {
    window.removeEventListener("pointerup", this._onPointerUp);
    window.removeEventListener("keydown", this._onKeyDown);
  }

  setConfig(config) {
    this._config = {
      type: config?.type || "custom:greenhouse-zone-card",
      title: config?.title !== undefined ? config.title : "Greenhouse",
      temperature_entity: config?.temperature_entity || "",
      dry_threshold: Number.isFinite(Number(config?.dry_threshold)) ? Number(config.dry_threshold) : 30,
      wet_threshold: Number.isFinite(Number(config?.wet_threshold)) ? Number(config.wet_threshold) : 75,
      layout: Array.isArray(config?.layout) || typeof config?.layout === "string"
        ? [...(Array.isArray(config.layout) ? config.layout : normalizeLayoutLines(config.layout).matrix.map((r) => r.join("")))]
        : [...DEFAULT_LAYOUT],
      zones: config?.zones ? JSON.parse(JSON.stringify(config.zones)) : {},
    };

    if (!this._initialized) {
      this._buildShell();
      this._initialized = true;
    }
    this._syncEditorUI();
  }

  set hass(hass) {
    this._hass = hass;
    if (!this._initialized) return;

    const lang = (hass?.locale?.language || hass?.language || "en").toLowerCase();
    const normalized = lang.startsWith("cs") ? "cs" : "en";
    if (normalized !== this._lastLang) {
      this._lastLang = normalized;
      this._refreshLocalizedShell();
    }

    const generalForm = this.shadowRoot.getElementById("general-form");
    if (generalForm) {
      generalForm.hass = hass;
      generalForm.computeLabel = (s) => this._t(GENERAL_LABEL_KEYS[s.name] || s.name);
    }

    this.shadowRoot.querySelectorAll(".zone-form").forEach((zf) => {
      zf.hass = hass;
      zf.computeLabel = (s) => this._t(ZONE_LABEL_KEYS[s.name] || s.name, { id: zf.dataset?.zoneId || "" });
    });
  }

  _refreshLocalizedShell() {
    const setText = (id, value) => {
      const el = this.shadowRoot.getElementById(id);
      if (el) el.textContent = value;
    };
    const setTitle = (id, value) => {
      const el = this.shadowRoot.getElementById(id);
      if (el) el.title = value;
    };
    setText("grid-layout-title", this._t("grid_layout"));
    setText("zone-sensors-title", this._t("zone_sensors"));
    setTitle("rem-row-btn", this._t("remove_row"));
    setTitle("add-row-btn", this._t("add_row"));
    setTitle("rem-col-btn", this._t("remove_column"));
    setTitle("add-col-btn", this._t("add_column"));
    setText("autofix-btn", this._t("split_ids"));
    // stepper labels are static-positioned spans; easiest to rebuild shell labels
    const labels = this.shadowRoot.querySelectorAll(".stepper-label");
    if (labels[0]) labels[0].textContent = this._t("row");
    if (labels[1]) labels[1].textContent = this._t("col");
    const hint = this.shadowRoot.getElementById("grid-hint");
    if (hint) hint.textContent = this._t("grid_hint");
    this._renderBrushPalette();
    this._syncValidationBanner();
    this._renderZonesList();
  }

  _emitConfig() {
    this.dispatchEvent(
      new CustomEvent("config-changed", {
        bubbles: true,
        composed: true,
        detail: { config: this._config },
      })
    );
  }

  _ensureZoneConfig(id) {
    if (!this._config.zones[id]) {
      this._config.zones[id] = {
        name: `Zone ${id}`,
        entity: "",
      };
    }
    return this._config.zones[id];
  }

  _setLayoutFromMatrix(matrix) {
    this._config.layout = matrix.map((r) => r.join(""));
    this._syncEditorUI();
    this._emitConfig();
  }

  _removeZone(id) {
    if (!id || id === ".") return;
    const { matrix } = normalizeLayoutLines(this._config.layout);
    const cleaned = matrix.map((row) => row.map((cell) => (cell === id ? "." : cell)));

    delete this._config.zones[id];
    this._extraBrushes = this._extraBrushes.filter((b) => b !== id);

    if (this._activeBrush === id) {
      const { zones } = parsePolyominoes(cleaned);
      const remaining = Array.from(new Set([...this._extraBrushes, ...Object.keys(zones)])).sort();
      this._activeBrush = remaining[0] || ".";
    }

    this._setLayoutFromMatrix(cleaned);
  }

  _t(key, vars) {
    return localize(this._hass, key, vars);
  }

  _buildShell() {
    this.shadowRoot.innerHTML = `
      <style>${EDITOR_STYLES}</style>
      <div class="editor-root">
        <ha-form id="general-form"></ha-form>

        <div class="section">
          <div class="section-header">
            <div style="display:flex;align-items:center;gap:8px;">
              <h3 class="section-title" id="grid-layout-title">${this._t("grid_layout")}</h3>
              <span id="grid-dim-badge" class="dim-badge mono">4 × 3</span>
            </div>
            <div class="steppers">
              <div class="stepper-group">
                <button type="button" id="rem-row-btn" class="stepper-btn" title="${this._t("remove_row")}">−</button>
                <span class="stepper-label">${this._t("row")}</span>
                <button type="button" id="add-row-btn" class="stepper-btn" title="${this._t("add_row")}">+</button>
              </div>
              <div class="stepper-group">
                <button type="button" id="rem-col-btn" class="stepper-btn" title="${this._t("remove_column")}">−</button>
                <span class="stepper-label">${this._t("col")}</span>
                <button type="button" id="add-col-btn" class="stepper-btn" title="${this._t("add_column")}">+</button>
              </div>
            </div>
          </div>

          <div class="brush-bar">
            <div id="brush-palette" class="brush-palette"></div>
            <span class="hint" id="grid-hint">${this._t("grid_hint")}</span>
          </div>

          <div class="blueprint-surface">
            <div id="paint-grid" class="paint-grid"></div>
          </div>

          <ha-alert id="validation-banner" alert-type="warning" style="display:none;">
            <span id="validation-msg"></span>
            <ha-button slot="action" id="autofix-btn">${this._t("split_ids")}</ha-button>
          </ha-alert>
        </div>

        <div class="section">
          <div class="section-header">
            <h3 class="section-title" id="zone-sensors-title">${this._t("zone_sensors")}</h3>
          </div>
          <div id="zones-config-list" class="zones-list"></div>
        </div>
      </div>
    `;

    const generalForm = this.shadowRoot.getElementById("general-form");
    generalForm.schema = GENERAL_SCHEMA;
    generalForm.computeLabel = (s) => this._t(GENERAL_LABEL_KEYS[s.name] || s.name);
    generalForm.hass = this._hass;
    generalForm.addEventListener("value-changed", (e) => {
      e.stopPropagation();
      this._config = { ...this._config, ...e.detail.value };
      this._emitConfig();
    });

    this._bindShellEvents();
  }

  _bindShellEvents() {
    this.shadowRoot.getElementById("add-row-btn").addEventListener("click", () => {
      const { numCols, matrix } = normalizeLayoutLines(this._config.layout);
      matrix.push(Array(numCols).fill("."));
      this._setLayoutFromMatrix(matrix);
    });

    this.shadowRoot.getElementById("rem-row-btn").addEventListener("click", () => {
      const { numRows, matrix } = normalizeLayoutLines(this._config.layout);
      if (numRows <= 1) return;
      matrix.pop();
      this._setLayoutFromMatrix(matrix);
    });

    this.shadowRoot.getElementById("add-col-btn").addEventListener("click", () => {
      const { matrix } = normalizeLayoutLines(this._config.layout);
      matrix.forEach((r) => r.push("."));
      this._setLayoutFromMatrix(matrix);
    });

    this.shadowRoot.getElementById("rem-col-btn").addEventListener("click", () => {
      const { numCols, matrix } = normalizeLayoutLines(this._config.layout);
      if (numCols <= 1) return;
      matrix.forEach((r) => r.pop());
      this._setLayoutFromMatrix(matrix);
    });

    this.shadowRoot.getElementById("autofix-btn").addEventListener("click", () => {
      this._autofixDisconnectedIslands();
    });
  }

  _handleKeyDown(e) {
    const activeEl = this.shadowRoot.activeElement || document.activeElement;
    if (activeEl && ["INPUT", "TEXTAREA", "HA-FORM"].includes(activeEl.tagName)) return;
    if (!this._config) return;

    const key = e.key.toUpperCase();
    if (key === "." || /^[1-9A-Z]$/.test(key)) {
      this._activeBrush = key;
      if (key !== "." && !this._extraBrushes.includes(key)) {
        this._extraBrushes.push(key);
      }
      const { matrix } = normalizeLayoutLines(this._config.layout);
      const { zones } = parsePolyominoes(matrix);
      this._renderBrushPalette(Object.keys(zones).sort());
    }
  }

  _syncEditorUI() {
    if (!this._config) return;

    const generalForm = this.shadowRoot.getElementById("general-form");
    if (generalForm) {
      generalForm.hass = this._hass;
      generalForm.data = {
        title: this._config.title,
        temperature_entity: this._config.temperature_entity,
        dry_threshold: this._config.dry_threshold,
        wet_threshold: this._config.wet_threshold,
      };
    }

    const { matrix } = normalizeLayoutLines(this._config.layout);
    const { zones, disconnectedIds } = parsePolyominoes(matrix);
    const activeIds = Object.keys(zones).sort();

    const banner = this.shadowRoot.getElementById("validation-banner");
    const msgEl = this.shadowRoot.getElementById("validation-msg");
    if (disconnectedIds.size > 0) {
      banner.style.display = "block";
      msgEl.textContent = this._t("disconnected_islands_editor", { zones: Array.from(disconnectedIds).join(", ") });
    } else {
      banner.style.display = "none";
    }

    this._renderBrushPalette(activeIds);
    this._renderPaintGrid(matrix, disconnectedIds);
    this._renderZoneConfigList(activeIds);
  }

  _renderBrushPalette(activeIds) {
    const paletteEl = this.shadowRoot.getElementById("brush-palette");
    const allIds = Array.from(new Set([...this._extraBrushes, ...activeIds])).sort();
    paletteEl.innerHTML = "";

    allIds.forEach((id) => {
      const color = getZoneVisualColor(id);
      const isActive = this._activeBrush === id;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = id;
      btn.title = this._t("brush_zone", { id });
      btn.className = "brush-btn mono";

      if (isActive) {
        btn.style.backgroundColor = color.pill;
        btn.style.borderColor = color.pill;
        btn.style.color = "#0b0f14";
      } else {
        btn.style.color = color.border;
      }

      btn.addEventListener("click", () => {
        this._activeBrush = id;
        this._renderBrushPalette(activeIds);
      });
      paletteEl.appendChild(btn);
    });

    const addBtn = document.createElement("button");
    addBtn.type = "button";
    addBtn.textContent = "+";
    addBtn.title = this._t("add_next_zone_id");
    addBtn.className = "brush-btn mono";
    addBtn.addEventListener("click", () => {
      const candidates = "123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
      const nextId = candidates.find((ch) => !allIds.includes(ch)) || "9";
      if (!this._extraBrushes.includes(nextId)) this._extraBrushes.push(nextId);
      this._activeBrush = nextId;
      this._ensureZoneConfig(nextId);
      this._syncEditorUI();
      this._emitConfig();
    });
    paletteEl.appendChild(addBtn);

    const remBtn = document.createElement("button");
    remBtn.type = "button";
    remBtn.textContent = "−";
    remBtn.title = this._activeBrush !== "." ? this._t("remove_zone", { id: this._activeBrush }) : this._t("select_zone_to_remove");
    remBtn.className = "brush-btn mono";
    remBtn.disabled = this._activeBrush === ".";
    remBtn.style.opacity = this._activeBrush === "." ? "0.4" : "1";
    remBtn.addEventListener("click", () => {
      if (this._activeBrush !== ".") {
        this._removeZone(this._activeBrush);
      }
    });
    paletteEl.appendChild(remBtn);

    const pathBtn = document.createElement("button");
    pathBtn.type = "button";
    pathBtn.innerHTML = `<span class="mono" style="font-weight:700;">·</span><span>${this._t("path")}</span>`;
    pathBtn.title = this._t("walkway_empty");
    const isPathActive = this._activeBrush === ".";
    pathBtn.className = "path-btn";
    pathBtn.style.backgroundColor = isPathActive ? "var(--primary-color, #38bdf8)" : "transparent";
    pathBtn.style.border = isPathActive ? "1px solid var(--primary-color, #38bdf8)" : "1px dashed var(--divider-color)";
    pathBtn.style.color = isPathActive ? "var(--text-primary-color, #ffffff)" : "var(--secondary-text-color)";
    pathBtn.addEventListener("click", () => {
      this._activeBrush = ".";
      this._renderBrushPalette(activeIds);
    });
    paletteEl.appendChild(pathBtn);
  }

  _isCellInDragSelection(r, c) {
    if (!this._isDragging || this._freehandMode || !this._dragStart || !this._dragCurrent) return false;
    const minR = Math.min(this._dragStart.r, this._dragCurrent.r);
    const maxR = Math.max(this._dragStart.r, this._dragCurrent.r);
    const minC = Math.min(this._dragStart.c, this._dragCurrent.c);
    const maxC = Math.max(this._dragStart.c, this._dragCurrent.c);
    return r >= minR && r <= maxR && c >= minC && c <= maxC;
  }

  _renderPaintGrid(matrix, disconnectedIds) {
    const numRows = matrix.length;
    const numCols = matrix[0].length;
    const gridEl = this.shadowRoot.getElementById("paint-grid");

    this.shadowRoot.getElementById("grid-dim-badge").textContent = `${numCols} × ${numRows}`;
    gridEl.style.gridTemplateColumns = `repeat(${numCols}, minmax(0, 1fr))`;
    gridEl.innerHTML = "";

    for (let r = 0; r < numRows; r++) {
      for (let c = 0; c < numCols; c++) {
        const val = matrix[r][c];
        const inDrag = this._isCellInDragSelection(r, c);
        const displayVal = inDrag ? this._activeBrush : val;

        const cell = document.createElement("div");
        cell.className = "paint-cell mono";

        const sameTop = r > 0 && (this._isCellInDragSelection(r - 1, c) ? this._activeBrush : matrix[r - 1][c]) === displayVal;
        const sameBottom = r < numRows - 1 && (this._isCellInDragSelection(r + 1, c) ? this._activeBrush : matrix[r + 1][c]) === displayVal;
        const sameLeft = c > 0 && (this._isCellInDragSelection(r, c - 1) ? this._activeBrush : matrix[r][c - 1]) === displayVal;
        const sameRight = c < numCols - 1 && (this._isCellInDragSelection(r, c + 1) ? this._activeBrush : matrix[r][c + 1]) === displayVal;

        if (displayVal === ".") {
          cell.style.backgroundColor = "transparent";
          cell.style.border = "1px dashed var(--divider-color)";
          cell.style.borderRadius = "7px";
          cell.style.color = "var(--secondary-text-color)";
          cell.textContent = "·";
        } else {
          const color = getZoneVisualColor(displayVal);
          const isIslandError = !inDrag && disconnectedIds.has(displayVal);
          const borderColor = isIslandError ? "#f59e0b" : color.border;

          cell.style.backgroundColor = isIslandError ? "rgba(245, 158, 11, 0.18)" : color.bg;
          cell.style.color = isIslandError ? "#f59e0b" : color.border;
          cell.style.borderStyle = isIslandError ? "dashed" : "solid";
          cell.style.borderColor = borderColor;
          cell.style.borderTopWidth = sameTop ? "1px" : "2px";
          cell.style.borderBottomWidth = sameBottom ? "1px" : "2px";
          cell.style.borderLeftWidth = sameLeft ? "1px" : "2px";
          cell.style.borderRightWidth = sameRight ? "1px" : "2px";

          if (sameTop) cell.style.borderTopColor = `${borderColor}33`;
          if (sameBottom) cell.style.borderBottomColor = `${borderColor}33`;
          if (sameLeft) cell.style.borderLeftColor = `${borderColor}33`;
          if (sameRight) cell.style.borderRightColor = `${borderColor}33`;

          const tl = !sameTop && !sameLeft ? "8px" : "2px";
          const tr = !sameTop && !sameRight ? "8px" : "2px";
          const bl = !sameBottom && !sameLeft ? "8px" : "2px";
          const br = !sameBottom && !sameRight ? "8px" : "2px";
          cell.style.borderRadius = `${tl} ${tr} ${br} ${bl}`;
          cell.textContent = displayVal;
        }

        if (inDrag) {
          cell.style.outline = "2px solid var(--primary-color, #38bdf8)";
          cell.style.outlineOffset = "-2px";
        }

        cell.addEventListener("pointerdown", (e) => {
          e.preventDefault();
          this._isDragging = true;
          this._freehandMode = e.altKey;
          this._dragStart = { r, c };
          this._dragCurrent = { r, c };

          if (this._freehandMode) {
            this._applyCellPaint(r, c, this._activeBrush);
          } else {
            this._renderPaintGrid(matrix, disconnectedIds);
          }
        });

        cell.addEventListener("pointerenter", () => {
          if (!this._isDragging) return;
          this._dragCurrent = { r, c };
          if (this._freehandMode) {
            this._applyCellPaint(r, c, this._activeBrush);
          } else {
            this._renderPaintGrid(matrix, disconnectedIds);
          }
        });

        gridEl.appendChild(cell);
      }
    }
  }

  _applyCellPaint(r, c, brushChar) {
    const { matrix } = normalizeLayoutLines(this._config.layout);
    if (matrix[r] && matrix[r][c] !== undefined) {
      matrix[r][c] = brushChar;
      if (brushChar !== ".") this._ensureZoneConfig(brushChar);
      this._setLayoutFromMatrix(matrix);
    }
  }

  _commitDragSelection() {
    if (!this._isDragging) return;
    const wasFreehand = this._freehandMode;
    const start = this._dragStart;
    const end = this._dragCurrent;

    this._isDragging = false;
    this._freehandMode = false;
    this._dragStart = null;
    this._dragCurrent = null;

    if (wasFreehand || !start || !end) {
      this._syncEditorUI();
      return;
    }

    const { matrix } = normalizeLayoutLines(this._config.layout);
    const minR = Math.min(start.r, end.r);
    const maxR = Math.max(start.r, end.r);
    const minC = Math.min(start.c, end.c);
    const maxC = Math.max(start.c, end.c);

    for (let r = minR; r <= maxR; r++) {
      for (let c = minC; c <= maxC; c++) {
        matrix[r][c] = this._activeBrush;
      }
    }
    if (this._activeBrush !== ".") this._ensureZoneConfig(this._activeBrush);
    this._setLayoutFromMatrix(matrix);
  }

  _autofixDisconnectedIslands() {
    const { numRows, numCols, matrix } = normalizeLayoutLines(this._config.layout);
    const { disconnectedIds } = parsePolyominoes(matrix);
    if (disconnectedIds.size === 0) return;

    const usedIds = new Set(matrix.flat().filter((ch) => ch !== "."));
    const candidates = "123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
    const nextFreeId = () => {
      const found = candidates.find((ch) => !usedIds.has(ch)) || "9";
      usedIds.add(found);
      return found;
    };

    const visited = new Set();
    const seenZoneFirstIsland = new Set();

    for (let r = 0; r < numRows; r++) {
      for (let c = 0; c < numCols; c++) {
        const id = matrix[r][c];
        const key = `${r},${c}`;
        if (id === "." || visited.has(key)) continue;

        const comp = [];
        const queue = [[r, c]];
        visited.add(key);
        while (queue.length > 0) {
          const [cr, cc] = queue.shift();
          comp.push([cr, cc]);
          for (const [nr, nc] of [[cr - 1, cc], [cr + 1, cc], [cr, cc - 1], [cr, cc + 1]]) {
            const nKey = `${nr},${nc}`;
            if (
              nr >= 0 &&
              nr < numRows &&
              nc >= 0 &&
              nc < numCols &&
              matrix[nr][nc] === id &&
              !visited.has(nKey)
            ) {
              visited.add(nKey);
              queue.push([nr, nc]);
            }
          }
        }

        if (!seenZoneFirstIsland.has(id)) {
          seenZoneFirstIsland.add(id);
        } else {
          const newId = nextFreeId();
          if (!this._extraBrushes.includes(newId)) this._extraBrushes.push(newId);
          this._ensureZoneConfig(newId);
          comp.forEach(([cr, cc]) => {
            matrix[cr][cc] = newId;
          });
        }
      }
    }

    this._setLayoutFromMatrix(matrix);
  }

  _renderZoneConfigList(activeIds) {
    const listEl = this.shadowRoot.getElementById("zones-config-list");
    const zoneKey = activeIds.join(",");

    if (zoneKey === this._lastZoneKey) {
      this.shadowRoot.querySelectorAll(".zone-form").forEach((zf) => {
        const id = zf.dataset.zoneId;
        const zData = this._ensureZoneConfig(id);
        zf.hass = this._hass;
        zf.data = { name: zData.name || "", entity: zData.entity || "" };
      });
      return;
    }

    this._lastZoneKey = zoneKey;
    listEl.innerHTML = "";

    if (activeIds.length === 0) {
      listEl.innerHTML = `<p class="hint">${this._t("paint_zone_hint")}</p>`;
      return;
    }

    activeIds.forEach((id) => {
      const zData = this._ensureZoneConfig(id);
      const color = getZoneVisualColor(id);

      const row = document.createElement("div");
      row.className = "zone-row";

      const badge = document.createElement("span");
      badge.className = "zone-badge mono";
      badge.textContent = id;
      badge.style.color = color.border;
      badge.style.borderColor = `${color.border}66`;
      badge.style.backgroundColor = color.bg;

      const form = document.createElement("ha-form");
      form.className = "zone-form";
      form.dataset.zoneId = id;
      form.schema = ZONE_SCHEMA;
      form.computeLabel = (s) => this._t(ZONE_LABEL_KEYS[s.name] || s.name, { id });
      form.hass = this._hass;
      form.data = { name: zData.name || "", entity: zData.entity || "" };
      form.addEventListener("value-changed", (e) => {
        e.stopPropagation();
        this._config.zones[id] = {
          ...this._config.zones[id],
          ...e.detail.value,
        };
        this._emitConfig();
      });

      const removeBtn = document.createElement("button");
      removeBtn.type = "button";
      removeBtn.className = "zone-remove-btn";
      removeBtn.textContent = "×";
      removeBtn.title = this._t("remove_zone", { id });
      removeBtn.addEventListener("click", () => this._removeZone(id));

      row.appendChild(badge);
      row.appendChild(form);
      row.appendChild(removeBtn);
      listEl.appendChild(row);
    });
  }
}

/* --- src/index.js --- */
if (!customElements.get("greenhouse-zone-card")) {
  customElements.define("greenhouse-zone-card", GreenhouseZoneCard);
}
if (!customElements.get("greenhouse-zone-card-editor")) {
  customElements.define("greenhouse-zone-card-editor", GreenhouseZoneCardEditor);
}

window.customCards = window.customCards || [];
if (!window.customCards.some((c) => c.type === "greenhouse-zone-card")) {
  window.customCards.push({
    type: "greenhouse-zone-card",
    name: "Greenhouse Zone Card",
    preview: true,
    description:
      "Top-down polyomino grid card for greenhouse soil moisture zones with a visual drag-to-paint layout editor.",
  });
}

console.info(
  `%c GREENHOUSE-ZONE-CARD %c v${CARD_VERSION} `,
  "color: #0b0f14; background: #38bdf8; font-weight: 700; padding: 2px 6px; border-radius: 4px 0 0 4px;",
  "color: #e1e1e1; background: #1c1c1c; font-weight: 600; padding: 2px 6px; border-radius: 0 4px 4px 0;"
);
