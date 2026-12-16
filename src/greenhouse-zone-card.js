import { DEFAULT_LAYOUT } from "./constants.js";
import {
  escapeHtml,
  getMoistureStyle,
  normalizeLayoutLines,
  parsePolyominoes,
} from "./grid-utils.js";

export class GreenhouseZoneCard extends HTMLElement {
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
