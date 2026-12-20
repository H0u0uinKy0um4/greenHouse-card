import { DEFAULT_LAYOUT } from "./constants.js";

export function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function normalizeLayoutLines(layout) {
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

export function findBestLabelRect(cellsSet, numRows, numCols) {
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

export function parsePolyominoes(matrix) {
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

export function getMoistureStyle(val, dryThreshold, wetThreshold) {
  if (val === null || Number.isNaN(val)) {
    return {
      bg: "rgba(148, 163, 184, 0.10)",
      border: "#64748b",
      gradient: "linear-gradient(180deg, rgba(100,116,139,0.22) 0%, rgba(30,41,59,0.12) 100%)",
      bar: "#94a3b8",
      pillBg: "#475569",
      status: "UNKNOWN",
    };
  }
  if (val < dryThreshold) {
    return {
      bg: "rgba(217, 119, 6, 0.22)",
      border: "#f59e0b",
      gradient: "linear-gradient(180deg, rgba(217,119,6,0.32) 0%, rgba(120,53,15,0.14) 100%)",
      bar: "#f59e0b",
      pillBg: "#b45309",
      status: "DRY",
    };
  }
  if (val > wetThreshold) {
    return {
      bg: "rgba(59, 130, 246, 0.24)",
      border: "#3b82f6",
      gradient: "linear-gradient(180deg, rgba(37,99,235,0.32) 0%, rgba(30,58,138,0.14) 100%)",
      bar: "#3b82f6",
      pillBg: "#2563eb",
      status: "WET",
    };
  }
  return {
    bg: "rgba(34, 197, 94, 0.20)",
    border: "#22c55e",
    gradient: "linear-gradient(180deg, rgba(22,163,74,0.32) 0%, rgba(20,83,45,0.14) 100%)",
    bar: "#22c55e",
    pillBg: "#16a34a",
    status: "OPTIMAL",
  };
}
