import { DEFAULT_LAYOUT } from "./constants.js";
import { localize } from "./localize.js";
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
