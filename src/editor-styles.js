export const EDITOR_STYLES = `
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
