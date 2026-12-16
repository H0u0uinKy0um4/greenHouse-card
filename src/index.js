import { CARD_VERSION } from "./constants.js";
import { GreenhouseZoneCard } from "./greenhouse-zone-card.js";
import { GreenhouseZoneCardEditor } from "./greenhouse-zone-card-editor.js";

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
