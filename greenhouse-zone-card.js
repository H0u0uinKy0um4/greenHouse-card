/**
 * Greenhouse Zone Card (bundled for HACS)
 * Source files live in ./src/ — run `npm run build` after editing.
 */
/* --- src/constants.js --- */
const CARD_VERSION = "1.0.0";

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
    return { bg: "rgba(148, 163, 184, 0.12)", border: "#64748b" };
  }
  if (val < dryThreshold) {
    return { bg: "rgba(217, 119, 6, 0.22)", border: "#d97706" };
  }
  if (val > wetThreshold) {
    return { bg: "rgba(59, 130, 246, 0.24)", border: "#3b82f6" };
  }
  return { bg: "rgba(34, 197, 94, 0.20)", border: "#22c55e" };
}

/* --- src/editor-styles.js --- */
const EDITOR_STYLES = `
  :host {
    display: block;
    font-family: var(--paper-font-body1_-_font-family, 'Inter', -apple-system, BlinkMacSystemFont, sans-serif);
    color: var(--primary-text-color, #e1e1e1);
  }
  .mono {
    font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace;
  }
  .editor-root {
    display: flex;
    flex-direction: column;
    gap: 18px;
    padding: 4px 0;
  }
  .section {
    display: flex;
    flex-direction: column;
    gap: 12px;
    padding-bottom: 16px;
    border-bottom: 1px solid var(--divider-color, rgba(255, 255, 255, 0.08));
  }
  .section:last-child {
    border-bottom: none;
    padding-bottom: 0;
  }
  .grid-2 {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 10px;
  }
  @media (max-width: 520px) {
    .grid-2 {
      grid-template-columns: 1fr;
    }
  }
  .field {
    display: flex;
    flex-direction: column;
    gap: 5px;
  }
  .field label {
    font-size: 11px;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    color: var(--secondary-text-color, #9b9b9b);
  }
  input[type="text"],
  input[type="number"] {
    background: var(--secondary-background-color, #121315);
    border: 1px solid var(--divider-color, rgba(255, 255, 255, 0.14));
    border-radius: 8px;
    padding: 8px 10px;
    font-size: 12px;
    color: var(--primary-text-color, #ffffff);
    box-sizing: border-box;
    width: 100%;
    outline: none;
  }
  input:focus {
    border-color: var(--primary-color, #38bdf8);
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
    font-weight: 600;
    margin: 0;
  }
  .dim-badge {
    font-size: 11px;
    font-weight: 500;
    padding: 2px 8px;
    border-radius: 6px;
    background: rgba(127, 127, 127, 0.12);
    border: 1px solid var(--divider-color, rgba(255, 255, 255, 0.1));
    color: var(--secondary-text-color, #a3a3a3);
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
    background: var(--secondary-background-color, #141414);
    border: 1px solid var(--divider-color, rgba(255, 255, 255, 0.12));
    padding: 2px;
    font-size: 11px;
  }
  .stepper-btn {
    width: 24px;
    height: 24px;
    border: none;
    background: transparent;
    color: var(--primary-text-color, #ddd);
    border-radius: 6px;
    cursor: pointer;
    font-weight: 600;
  }
  .stepper-btn:hover {
    background: rgba(127, 127, 127, 0.2);
  }
  .stepper-label {
    padding: 0 6px;
    color: var(--secondary-text-color, #8e8e8e);
    user-select: none;
  }
  .brush-bar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    background: var(--secondary-background-color, #141414);
    padding: 8px 10px;
    border-radius: 10px;
    border: 1px solid var(--divider-color, rgba(255, 255, 255, 0.08));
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
    border-radius: 7px;
    border: 1px solid rgba(255, 255, 255, 0.12);
    background: rgba(255, 255, 255, 0.03);
    font-size: 12px;
    font-weight: 600;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .path-btn {
    height: 28px;
    padding: 0 10px;
    border-radius: 7px;
    font-size: 11px;
    font-weight: 500;
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    gap: 4px;
  }
  .hint {
    font-size: 11px;
    color: var(--secondary-text-color, #7a7a7a);
  }
  .blueprint-surface {
    background-color: #131517;
    background-image: radial-gradient(rgba(255, 255, 255, 0.11) 1px, transparent 1px);
    background-size: 14px 14px;
    border-radius: 10px;
    border: 1px solid var(--divider-color, rgba(255, 255, 255, 0.1));
    padding: 12px;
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
    max-height: 64px;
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
    filter: brightness(1.22);
  }
  .validation-banner {
    display: none;
    border-radius: 10px;
    background: rgba(245, 158, 11, 0.12);
    border: 1px solid rgba(245, 158, 11, 0.45);
    padding: 8px 12px;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    font-size: 11px;
    color: #fde68a;
  }
  .validation-banner.visible {
    display: flex;
  }
  .autofix-btn {
    flex-shrink: 0;
    font-size: 11px;
    font-weight: 600;
    padding: 5px 10px;
    border-radius: 7px;
    background: rgba(245, 158, 11, 0.25);
    border: 1px solid rgba(245, 158, 11, 0.4);
    color: #fef3c7;
    cursor: pointer;
  }
  .zone-card {
    background: var(--secondary-background-color, #141414);
    border: 1px solid var(--divider-color, rgba(255, 255, 255, 0.08));
    border-radius: 10px;
    padding: 10px;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .zone-card-top {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .zone-badge {
    font-size: 11px;
    font-weight: 700;
    padding: 2px 6px;
    border-radius: 5px;
    background: rgba(0, 0, 0, 0.4);
    border: 1px solid;
    flex-shrink: 0;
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
      temperature_entity: "sensor.greenhouse_temperature",
      dry_threshold: 30,
      wet_threshold: 75,
      layout: [...DEFAULT_LAYOUT],
      zones: {
        "1": { name: "Zone 1", entity: "sensor.soil_moisture_1" },
        "2": { name: "Zone 2", entity: "sensor.soil_moisture_2" },
        "3": { name: "Zone 3", entity: "sensor.soil_moisture_3" },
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
    if (this._config.temperature_entity) {
      entities.push(this._config.temperature_entity);
    }
    for (const z of Object.values(this._config.zones)) {
      if (z && z.entity) entities.push(z.entity);
    }
    return entities
      .map((eid) => {
        const st = this._hass.states[eid];
        return st ? `${eid}:${st.state}:${st.attributes?.unit_of_measurement || ""}` : `${eid}:missing`;
      })
      .join("|");
  }

  getCardSize() {
    if (!this._config) return 4;
    const { numRows } = normalizeLayoutLines(this._config.layout);
    return Math.max(2, numRows + 1);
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
    const name = zCfg.name || `Zone ${id}`;
    const entity = zCfg.entity || "";
    const stateObj = entity ? this._hass?.states?.[entity] : null;

    let numericVal = null;
    let displayVal = "—";

    if (stateObj && stateObj.state !== "unavailable" && stateObj.state !== "unknown") {
      const parsed = parseFloat(stateObj.state);
      if (!Number.isNaN(parsed)) {
        numericVal = parsed;
        const unit = stateObj.attributes?.unit_of_measurement || "%";
        displayVal = `${Math.round(parsed)}${unit}`;
      } else {
        displayVal = stateObj.state;
      }
    }

    return { name, entity, numericVal, displayVal };
  }

  _render() {
    if (!this._config) return;

    const { numRows, numCols, matrix } = normalizeLayoutLines(this._config.layout);
    const { zones, disconnectedIds } = parsePolyominoes(matrix);
    const tempText = this._getTempReadout();

    this.shadowRoot.innerHTML = `
      <style>
        :host {
          display: block;
          font-family: var(--paper-font-body1_-_font-family, 'Inter', -apple-system, BlinkMacSystemFont, sans-serif);
        }
        ha-card {
          padding: 16px;
          box-sizing: border-box;
        }
        .card-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          margin-bottom: 14px;
        }
        .card-title {
          font-size: 16px;
          font-weight: 500;
          color: var(--primary-text-color, #e1e1e1);
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }
        .card-temp {
          font-size: 14px;
          font-weight: 500;
          color: var(--secondary-text-color, #9b9b9b);
          cursor: pointer;
          flex-shrink: 0;
        }
        .card-temp:hover {
          color: var(--primary-text-color, #ffffff);
        }
        .gh-outline {
          border: 2px solid var(--divider-color, rgba(255, 255, 255, 0.22));
          border-radius: 10px;
          padding: 10px;
          background-color: rgba(127, 127, 127, 0.03);
        }
        .preview-grid {
          display: grid;
          grid-template-columns: repeat(${numCols}, minmax(0, 1fr));
          grid-template-rows: repeat(${numRows}, minmax(68px, auto));
          gap: 0;
        }
        .gh-cell {
          min-height: 68px;
          box-sizing: border-box;
          transition: background-color 0.2s ease, border-color 0.2s ease, filter 0.15s ease;
        }
        .gh-cell.interactive {
          cursor: pointer;
        }
        .gh-cell.interactive:hover {
          filter: brightness(1.15);
        }
        .gh-zone-label {
          pointer-events: none;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          padding: 10px 12px;
          box-sizing: border-box;
          z-index: 2;
          min-width: 0;
        }
        .zone-name {
          font-size: 12px;
          font-weight: 500;
          color: var(--secondary-text-color, #b5b5b5);
          line-height: 1.3;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }
        .zone-val {
          font-size: 20px;
          font-weight: 700;
          color: var(--primary-text-color, #ffffff);
          line-height: 1;
          letter-spacing: -0.02em;
          margin-top: 8px;
        }
        .error-footer {
          font-size: 11px;
          color: #f59e0b;
          margin: 10px 0 0 0;
        }
      </style>
      <ha-card>
        ${
          this._config.title || tempText
            ? `<div class="card-header">
                <span class="card-title">${escapeHtml(this._config.title || "")}</span>
                ${
                  tempText
                    ? `<span class="card-temp" id="temp-readout" title="${escapeHtml(this._config.temperature_entity)}">${escapeHtml(tempText)}</span>`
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
            ? `<p class="error-footer">Disconnected islands detected for Zone ${escapeHtml(
                Array.from(disconnectedIds).join(", ")
              )}. Use "Split IDs" in the visual editor.</p>`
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
          cell.style.margin = "3px";
          cell.style.borderRadius = "6px";
          cell.style.border = "1px dashed var(--divider-color, rgba(255,255,255,0.08))";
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

          cell.style.backgroundColor = mStyle.bg;
          cell.style.borderStyle = isIslandError ? "dashed" : "solid";
          cell.style.borderColor = borderColor;

          cell.style.borderTopWidth = sameTop ? "0px" : "1.5px";
          cell.style.borderBottomWidth = sameBottom ? "0px" : "1.5px";
          cell.style.borderLeftWidth = sameLeft ? "0px" : "1.5px";
          cell.style.borderRightWidth = sameRight ? "0px" : "1.5px";

          cell.style.marginTop = sameTop ? "0px" : "3px";
          cell.style.marginBottom = sameBottom ? "0px" : "3px";
          cell.style.marginLeft = sameLeft ? "0px" : "3px";
          cell.style.marginRight = sameRight ? "0px" : "3px";

          const tl = !sameTop && !sameLeft ? "8px" : "0px";
          const tr = !sameTop && !sameRight ? "8px" : "0px";
          const bl = !sameBottom && !sameLeft ? "8px" : "0px";
          const br = !sameBottom && !sameRight ? "8px" : "0px";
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

      const overlay = document.createElement("div");
      overlay.className = "gh-zone-label";
      overlay.style.gridRow = `${rect.minR + 1} / ${rect.maxR + 2}`;
      overlay.style.gridColumn = `${rect.minC + 1} / ${rect.maxC + 2}`;
      overlay.innerHTML = `
        <span class="zone-name">${escapeHtml(zState.name)}</span>
        <span class="zone-val">${escapeHtml(zState.displayVal)}</span>
      `;
      previewEl.appendChild(overlay);
    }
  }
}

/* --- src/greenhouse-zone-card-editor.js --- */
class GreenhouseZoneCardEditor extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._config = null;
    this._hass = null;
    this._initialized = false;

    this._activeBrush = "1";
    this._extraBrushes = ["1", "2", "3", "4"];
    this._isDragging = false;
    this._freehandMode = false;
    this._dragStart = null;
    this._dragCurrent = null;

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
    if (this._initialized) {
      this._populateEntityDatalist();
    }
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
        entity: `sensor.soil_moisture_${id.toLowerCase()}`,
      };
    }
    return this._config.zones[id];
  }

  _setLayoutFromMatrix(matrix) {
    this._config.layout = matrix.map((r) => r.join(""));
    this._syncEditorUI();
    this._emitConfig();
  }

  _populateEntityDatalist() {
    const datalist = this.shadowRoot.getElementById("ha-sensor-entities");
    if (!datalist || !this._hass?.states) return;

    const sensorIds = Object.keys(this._hass.states)
      .filter((eid) => eid.startsWith("sensor."))
      .sort();

    datalist.innerHTML = sensorIds
      .map((eid) => {
        const name = this._hass.states[eid]?.attributes?.friendly_name || "";
        return `<option value="${escapeHtml(eid)}">${escapeHtml(name)}</option>`;
      })
      .join("");
  }

  _buildShell() {
    this.shadowRoot.innerHTML = `
      <style>${EDITOR_STYLES}</style>
      <datalist id="ha-sensor-entities"></datalist>

      <div class="editor-root">
        <div class="section">
          <div class="grid-2">
            <div class="field">
              <label for="card-title-input">Card Title</label>
              <input id="card-title-input" type="text" placeholder="Greenhouse" />
            </div>
            <div class="field">
              <label for="temp-entity-input">Global Temp Entity</label>
              <input id="temp-entity-input" type="text" list="ha-sensor-entities" class="mono" placeholder="sensor.greenhouse_temperature" />
            </div>
          </div>
          <div class="grid-2">
            <div class="field">
              <label for="dry-threshold-input">Dry Threshold (%)</label>
              <input id="dry-threshold-input" type="number" min="0" max="100" />
            </div>
            <div class="field">
              <label for="wet-threshold-input">Wet Threshold (%)</label>
              <input id="wet-threshold-input" type="number" min="0" max="100" />
            </div>
          </div>
        </div>

        <div class="section">
          <div class="section-header">
            <div style="display:flex;align-items:center;gap:8px;">
              <h3 class="section-title">Grid Layout</h3>
              <span id="grid-dim-badge" class="dim-badge mono">4 × 3</span>
            </div>
            <div class="steppers">
              <div class="stepper-group">
                <button type="button" id="rem-row-btn" class="stepper-btn" title="Remove Row">−</button>
                <span class="stepper-label">Row</span>
                <button type="button" id="add-row-btn" class="stepper-btn" title="Add Row">+</button>
              </div>
              <div class="stepper-group">
                <button type="button" id="rem-col-btn" class="stepper-btn" title="Remove Column">−</button>
                <span class="stepper-label">Col</span>
                <button type="button" id="add-col-btn" class="stepper-btn" title="Add Column">+</button>
              </div>
            </div>
          </div>

          <div class="brush-bar">
            <div id="brush-palette" class="brush-palette"></div>
            <span class="hint">Drag or click · Alt freehand</span>
          </div>

          <div class="blueprint-surface">
            <div id="paint-grid" class="paint-grid"></div>
          </div>

          <div id="validation-banner" class="validation-banner">
            <span id="validation-msg"></span>
            <button type="button" id="autofix-btn" class="autofix-btn">Split IDs</button>
          </div>
        </div>

        <div class="section">
          <div class="section-header">
            <h3 class="section-title">Zone Sensor Mapping</h3>
            <span class="hint">1 moisture entity per zone</span>
          </div>
          <div id="zones-config-list" class="grid-2"></div>
        </div>
      </div>
    `;

    this._bindShellEvents();
    this._populateEntityDatalist();
  }

  _bindShellEvents() {
    this.shadowRoot.getElementById("card-title-input").addEventListener("input", (e) => {
      this._config.title = e.target.value;
      this._emitConfig();
    });

    this.shadowRoot.getElementById("temp-entity-input").addEventListener("input", (e) => {
      this._config.temperature_entity = e.target.value.trim();
      this._emitConfig();
    });

    this.shadowRoot.getElementById("dry-threshold-input").addEventListener("input", (e) => {
      const val = parseFloat(e.target.value);
      if (!Number.isNaN(val)) {
        this._config.dry_threshold = val;
        this._emitConfig();
      }
    });

    this.shadowRoot.getElementById("wet-threshold-input").addEventListener("input", (e) => {
      const val = parseFloat(e.target.value);
      if (!Number.isNaN(val)) {
        this._config.wet_threshold = val;
        this._emitConfig();
      }
    });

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
    if (activeEl && ["INPUT", "TEXTAREA"].includes(activeEl.tagName)) return;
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

    const titleInput = this.shadowRoot.getElementById("card-title-input");
    if (titleInput && document.activeElement !== titleInput && this.shadowRoot.activeElement !== titleInput) {
      titleInput.value = this._config.title || "";
    }

    const tempInput = this.shadowRoot.getElementById("temp-entity-input");
    if (tempInput && this.shadowRoot.activeElement !== tempInput) {
      tempInput.value = this._config.temperature_entity || "";
    }

    const dryInput = this.shadowRoot.getElementById("dry-threshold-input");
    if (dryInput && this.shadowRoot.activeElement !== dryInput) {
      dryInput.value = this._config.dry_threshold;
    }

    const wetInput = this.shadowRoot.getElementById("wet-threshold-input");
    if (wetInput && this.shadowRoot.activeElement !== wetInput) {
      wetInput.value = this._config.wet_threshold;
    }

    const { matrix } = normalizeLayoutLines(this._config.layout);
    const { zones, disconnectedIds } = parsePolyominoes(matrix);
    const activeIds = Object.keys(zones).sort();

    const banner = this.shadowRoot.getElementById("validation-banner");
    const msgEl = this.shadowRoot.getElementById("validation-msg");
    if (disconnectedIds.size > 0) {
      banner.classList.add("visible");
      msgEl.textContent = `Zone ${Array.from(disconnectedIds).join(", ")} has disconnected islands. Each sensor zone should be one continuous area.`;
    } else {
      banner.classList.remove("visible");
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
      btn.title = `Brush: Zone ${id}`;
      btn.className = "brush-btn mono";

      if (isActive) {
        btn.style.backgroundColor = color.pill;
        btn.style.borderColor = color.pill;
        btn.style.color = "#0b0f14";
        btn.style.boxShadow = `0 0 10px ${color.pill}55`;
      } else {
        btn.style.color = color.text;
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
    addBtn.title = "Add next Zone ID";
    addBtn.className = "brush-btn mono";
    addBtn.style.color = "#999";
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

    const pathBtn = document.createElement("button");
    pathBtn.type = "button";
    pathBtn.innerHTML = `<span class="mono" style="font-weight:700;">·</span><span>Path</span>`;
    pathBtn.title = "Walkway / Empty Space (.)";
    const isPathActive = this._activeBrush === ".";
    pathBtn.className = "path-btn";
    pathBtn.style.backgroundColor = isPathActive ? "rgba(255,255,255,0.2)" : "rgba(255,255,255,0.03)";
    pathBtn.style.border = isPathActive
      ? "1px solid rgba(255,255,255,0.5)"
      : "1px dashed rgba(255,255,255,0.2)";
    pathBtn.style.color = isPathActive ? "#ffffff" : "#999999";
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
          cell.style.backgroundColor = "rgba(255, 255, 255, 0.02)";
          cell.style.border = "1px dashed rgba(255, 255, 255, 0.14)";
          cell.style.borderRadius = "7px";
          cell.style.color = "#5a5a5a";
          cell.textContent = "·";
        } else {
          const color = getZoneVisualColor(displayVal);
          const isIslandError = !inDrag && disconnectedIds.has(displayVal);
          const borderColor = isIslandError ? "#f59e0b" : color.border;

          cell.style.backgroundColor = isIslandError ? "rgba(245, 158, 11, 0.18)" : color.bg;
          cell.style.color = isIslandError ? "#fde68a" : color.text;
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

          if (!sameTop && !sameLeft) {
            cell.innerHTML = `<span style="padding:2px 6px;border-radius:4px;background:rgba(0,0,0,0.45);font-size:11px;font-weight:700;">${escapeHtml(displayVal)}</span>`;
          } else {
            cell.innerHTML = `<span style="opacity:0.45;font-size:11px;">${escapeHtml(displayVal)}</span>`;
          }
        }

        if (inDrag) {
          cell.style.outline = "2px solid #38bdf8";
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
    listEl.innerHTML = "";

    if (activeIds.length === 0) {
      listEl.innerHTML = `<p class="hint" style="grid-column: 1 / -1;">Paint or type at least one zone character (e.g. 1, 2, 3) to map sensor entities.</p>`;
      return;
    }

    activeIds.forEach((id) => {
      const zData = this._ensureZoneConfig(id);
      const color = getZoneVisualColor(id);
      const card = document.createElement("div");
      card.className = "zone-card";

      card.innerHTML = `
        <div class="zone-card-top">
          <span class="zone-badge mono" style="color:${color.text}; border-color:${color.border}66;">${escapeHtml(id)}</span>
          <input type="text" class="zone-name-input" value="${escapeHtml(zData.name || "")}" placeholder="Zone Name" />
        </div>
        <div class="field">
          <input type="text" class="zone-entity-input mono" list="ha-sensor-entities" value="${escapeHtml(zData.entity || "")}" placeholder="sensor.soil_moisture_${escapeHtml(id.toLowerCase())}" />
        </div>
      `;

      card.querySelector(".zone-name-input").addEventListener("input", (e) => {
        zData.name = e.target.value;
        this._emitConfig();
      });

      card.querySelector(".zone-entity-input").addEventListener("input", (e) => {
        zData.entity = e.target.value.trim();
        this._emitConfig();
      });

      listEl.appendChild(card);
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
