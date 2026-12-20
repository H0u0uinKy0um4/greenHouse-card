import { DEFAULT_LAYOUT, getZoneVisualColor } from "./constants.js";
import { EDITOR_STYLES } from "./editor-styles.js";
import { localize } from "./localize.js";
import { normalizeLayoutLines, parsePolyominoes } from "./grid-utils.js";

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

export class GreenhouseZoneCardEditor extends HTMLElement {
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
