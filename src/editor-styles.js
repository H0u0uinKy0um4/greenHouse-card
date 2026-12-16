export const EDITOR_STYLES = `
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
