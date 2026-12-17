/**
 * Shared visual identity and design tokens for G0500: Pollution Detective.
 * Consumed by Canvas 2D renderers so canvas graphics match DOM CSS tokens.
 */
export const BRAND_THEME = Object.freeze({
  palette: Object.freeze({
    canopyBlack: "#091812",
    forestDark: "#0f241b",
    forestMid: "#1b4332",
    forestLeaf: "#40916c",
    mossBright: "#52b788",
    sprout: "#95d5b2",
    riverDeep: "#1d4e6e",
    riverBlue: "#2c7da0",
    skyBlue: "#61a5c2",
    mistBlue: "#89c2d9",
    creamText: "#edf4ee",
    sageMuted: "#a9c2b3",
    barkBorder: "#355e4b",
    brassAmber: "#d99b38",
    rustAlert: "#d95d4e",
  }),
  typography: Object.freeze({
    display: '"Trebuchet MS", "Segoe UI", system-ui, sans-serif',
    body: 'system-ui, -apple-system, "Segoe UI", sans-serif',
    mono: '"Cascadia Mono", "Consolas", "Courier New", monospace',
  }),
});
