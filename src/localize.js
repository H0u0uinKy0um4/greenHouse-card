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

export function localize(hass, key, vars = {}) {
  const lang = getLang(hass);
  const dict = TRANSLATIONS[lang] || TRANSLATIONS.en;
  let str = dict[key] ?? TRANSLATIONS.en[key] ?? key;
  for (const [k, v] of Object.entries(vars)) {
    str = str.replaceAll(`{${k}}`, String(v));
  }
  return str;
}
