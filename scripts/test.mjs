import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

import {
  findBestLabelRect,
  getMoistureStyle,
  normalizeLayoutLines,
  parsePolyominoes,
} from "../src/grid-utils.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");

// 1. Unit tests on src/grid-utils.js
const { numRows, numCols, matrix } = normalizeLayoutLines(["2223", "2223", "2211"]);
assert.equal(numRows, 3);
assert.equal(numCols, 4);

const { zones, disconnectedIds } = parsePolyominoes(matrix);
assert.equal(disconnectedIds.size, 0);
assert.equal(zones["2"].isConnected, true);
assert.deepEqual(zones["2"].labelRect, { minR: 0, maxR: 1, minC: 0, maxC: 2 });

const islandParse = parsePolyominoes(normalizeLayoutLines(["1.1", "...", "222"]).matrix);
assert.equal(islandParse.disconnectedIds.has("1"), true);
assert.equal(islandParse.disconnectedIds.has("2"), false);

assert.equal(getMoistureStyle(20, 30, 75).border, "#f59e0b");
assert.equal(getMoistureStyle(20, 30, 75).status, "DRY");
assert.equal(getMoistureStyle(50, 30, 75).border, "#22c55e");
assert.equal(getMoistureStyle(50, 30, 75).status, "OPTIMAL");
assert.equal(getMoistureStyle(85, 30, 75).border, "#3b82f6");
assert.equal(getMoistureStyle(85, 30, 75).status, "WET");
assert.equal(getMoistureStyle(null, 30, 75).border, "#64748b");
assert.equal(getMoistureStyle(null, 30, 75).status, "UNKNOWN");

// 2. Integration test on bundled greenhouse-zone-card.js
function makeEl(tag = "div") {
  return {
    tagName: tag.toUpperCase(),
    style: {},
    dataset: {},
    classList: {
      _set: new Set(),
      add(c) { this._set.add(c); },
      remove(c) { this._set.delete(c); },
      contains(c) { return this._set.has(c); },
    },
    children: [],
    _listeners: {},
    addEventListener(ev, fn) { (this._listeners[ev] = this._listeners[ev] || []).push(fn); },
    dispatchEvent(ev) { (this._listeners[ev.type] || []).forEach((fn) => fn(ev)); },
    appendChild(ch) { this.children.push(ch); return ch; },
    querySelector() { return makeEl(); },
    querySelectorAll() { return []; },
    getElementById() { return makeEl(); },
    attachShadow() {
      this.shadowRoot = makeEl("shadow");
      this.shadowRoot.activeElement = null;
      return this.shadowRoot;
    },
  };
}

const registry = new Map();
const sandbox = {
  console,
  Math,
  Number,
  String,
  Array,
  Object,
  Set,
  Map,
  JSON,
  Error,
  CustomEvent: class CustomEvent {
    constructor(type, init) {
      this.type = type;
      this.detail = init?.detail;
    }
  },
  HTMLElement: class HTMLElement {
    constructor() {
      Object.assign(this, makeEl("custom"));
    }
  },
  customElements: {
    define(name, cls) { registry.set(name, cls); },
    get(name) { return registry.get(name); },
  },
  window: { customCards: [], addEventListener() {}, removeEventListener() {} },
  document: {
    createElement(tag) {
      const Cls = registry.get(tag);
      return Cls ? new Cls() : makeEl(tag);
    },
    activeElement: null,
  },
};

const bundleCode = fs.readFileSync(path.join(rootDir, "greenhouse-zone-card.js"), "utf8");
vm.runInNewContext(bundleCode, sandbox);

const Card = registry.get("greenhouse-zone-card");
const Editor = registry.get("greenhouse-zone-card-editor");
assert.ok(Card && Editor, "Custom elements should be registered");
assert.equal(sandbox.window.customCards.length, 1);

const stub = Card.getStubConfig();
assert.equal(stub.temperature_entity, "");
assert.equal(stub.zones["1"].entity, "");

const testConfig = {
  ...stub,
  temperature_entity: "sensor.greenhouse_temperature",
  zones: {
    "1": { name: "Zone 1", entity: "sensor.soil_moisture_1" },
    "2": { name: "Zone 2", entity: "sensor.soil_moisture_2" },
    "3": { name: "Zone 3", entity: "sensor.soil_moisture_3" },
  },
};
const card = new Card();
card.setConfig(testConfig);
card.hass = {
  states: {
    "sensor.greenhouse_temperature": { state: "24.5", attributes: { unit_of_measurement: "°C" } },
    "sensor.soil_moisture_1": { state: "26", attributes: { unit_of_measurement: "%" } },
    "sensor.soil_moisture_2": { state: "54", attributes: { unit_of_measurement: "%" } },
    "sensor.soil_moisture_3": { state: "80", attributes: { unit_of_measurement: "%" } },
  },
};

assert.equal(card.getCardSize(), 5);
assert.ok(card.shadowRoot.innerHTML.includes("24.5 °C"));
assert.ok(card.shadowRoot.innerHTML.includes("Greenhouse"));

const editor = Card.getConfigElement();
editor.setConfig(stub);
editor.hass = card._hass;
let emitted = null;
editor.addEventListener("config-changed", (e) => { emitted = e.detail.config; });
editor._config.layout = ["1.1", "...", "222"];
editor._autofixDisconnectedIslands();
assert.deepEqual(emitted.layout, ["1.3", "...", "222"]);

editor._removeZone("3");
assert.deepEqual(emitted.layout, ["1..", "...", "222"]);
assert.equal(emitted.zones["3"], undefined);

console.log("All unit and bundle tests passed.");
