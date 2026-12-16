# Greenhouse Zone Card

A custom Home Assistant Lovelace card for visualizing greenhouse soil moisture zones on a top-down polyomino grid, complete with an interactive drag-to-paint visual configuration editor.

## Features

- **Polyomino Zone Grid**: Define rectangular, L-shaped, U-shaped, or custom-shaped planting beds using a simple ASCII matrix (`.` for walkways/paths).
- **Automatic Label Placement**: Calculates the largest inscribed rectangle inside each zone so names and moisture percentages never clip.
- **Moisture Threshold Coloring**:
  - **Dry** (`< dry_threshold`, default `30%`): Amber
  - **Optimal** (`dry_threshold` – `wet_threshold`): Green
  - **Wet** (`> wet_threshold`, default `75%`): Blue
- **Visual Config Editor**:
  - Drag-to-paint rectangular regions (or hold `Alt` for freehand)
  - Row/Column `+`/`−` steppers and quick layout presets
  - Disconnected island detection with one-click **Split IDs** autofix
  - Entity autocomplete from your Home Assistant `sensor.*` entities
- **Interactive**: Click any zone or the header temperature readout to open Home Assistant's More Info dialog.

## Installation

### HACS (Recommended)

1. Open **HACS** in Home Assistant.
2. Click **Frontend** → **⋮** (top right) → **Custom repositories**.
3. Add this repository URL with category **Dashboard** (Lovelace).
4. Search for **Greenhouse Zone Card** and click **Download**.
5. Refresh your browser.

### Manual

1. Download `greenhouse-zone-card.js` from the latest release.
2. Copy it to `<config>/www/greenhouse-zone-card.js`.
3. Add `/local/greenhouse-zone-card.js` as a **JavaScript Module** in **Settings → Dashboards → Resources**.

## Configuration

You can configure the card completely via the **Visual Editor** in Home Assistant, or in YAML:

```yaml
type: custom:greenhouse-zone-card
title: Greenhouse
temperature_entity: sensor.greenhouse_temperature
dry_threshold: 30
wet_threshold: 75
layout:
  - "2223"
  - "2223"
  - "2211"
zones:
  "1":
    name: Zone 1
    entity: sensor.soil_moisture_1
  "2":
    name: Zone 2
    entity: sensor.soil_moisture_2
  "3":
    name: Zone 3
    entity: sensor.soil_moisture_3
```

### Options

| Key | Type | Default | Description |
| --- | --- | --- | --- |
| `title` | string | `"Greenhouse"` | Card header title |
| `temperature_entity` | string | `""` | Optional temperature sensor entity ID |
| `dry_threshold` | number | `30` | Moisture % below which a zone is highlighted amber |
| `wet_threshold` | number | `75` | Moisture % above which a zone is highlighted blue |
| `layout` | list of strings | `["2223", "2223", "2211"]` | Grid rows; `.` represents empty walkway space |
| `zones` | map | `{}` | Map of zone ID character to `{ name, entity }` |
