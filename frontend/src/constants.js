export const GRID_X = 220;
export const GRID_Y = 160;
export const MAX_COLS = 4;

const palettes = {
  light: {
    categoryIO: '#286482', categoryCombinational: '#665092', categoryRouting: '#356B5B', categorySequential: '#805A25', categoryArithmetic: '#8C4555', categoryMemory: '#45658D', categoryUtility: '#596D32', categoryCustom: '#79578A',
    bg0: "#FDFCFA",
    bg1: "#F6F5F1",
    bg2: "#FBFAF7",
    bg3: "#FFFFFF",
    bg4: "#FFFFFF",
    bg5: "#EFECE6",
    border0: "#EFEDE8",
    border1: "#E4E2DC",
    border2: "#DCD9D1",
    textPrimary: "#15171A",
    textSecondary: "#5B5E66",
    textMuted: "#6B6E75",
    textCode: "#1F45AE",
    blue: "#C2552D",
    blueGlow: "#F3E6DF",
    cyan: "#1F45AE",
    green: "#24613A",
    amber: "#8A5A10",
    red: "#A8301F",
    purple: "#7B4BB8",
    violet: "#7B4BB8",
    sigInput: "#1F45AE",
    sigOutput: "#24613A",
    sigClock: "#8A5A10",
    sigReset: "#A8301F",
  },
  dark: {
    categoryIO: '#9CCFE7', categoryCombinational: '#B8A8E8', categoryRouting: '#8FCBB8', categorySequential: '#E5BF86', categoryArithmetic: '#DD9DAB', categoryMemory: '#9EBBE8', categoryUtility: '#B7C993', categoryCustom: '#C8AAD6',
    bg0: "#141518",
    bg1: "#111214",
    bg2: "#17181B",
    bg3: "#17181B",
    bg4: "#1D1F23",
    bg5: "#222429",
    border0: "#232529",
    border1: "#2A2C31",
    border2: "#34363C",
    textPrimary: "#ECEAE5",
    textSecondary: "#A3A5AB",
    textMuted: "#8B8D93",
    textCode: "#A9C2FF",
    blue: "#C2552D",
    blueGlow: "#3A2418",
    cyan: "#A9C2FF",
    green: "#7FD1A0",
    amber: "#E8C97A",
    red: "#F2A093",
    purple: "#A78BDB",
    violet: "#A78BDB",
    sigInput: "#A9C2FF",
    sigOutput: "#7FD1A0",
    sigClock: "#E8C97A",
    sigReset: "#F2A093",
  },
};
let legacyTheme = "light";
export function setLegacyTheme(theme) {
  legacyTheme = theme === "dark" ? "dark" : "light";
}
// Resolved hex values preserve the legacy alpha suffix and Canvas2D callers.
export const T = {
  fontUI: "'Inter', system-ui, sans-serif",
  fontMono: "'Ioskeley Mono', monospace",
  r4: "4px",
  r6: "6px",
  r8: "8px",
  r12: "12px",
};
for (const key of Object.keys(palettes.light))
  Object.defineProperty(T, key, {
    enumerable: true,
    get: () => palettes[legacyTheme][key],
  });

export const COLORS = {
  navy: T.bg2,
  blue: T.blue,
  border: T.border1,
  bg: T.bg0,
  text: T.textPrimary,
  accent: T.green,
};

export const nodeBox = {
  padding: "12px",
  borderRadius: "8px",
  get background() {
    return T.bg4;
  },
  get border() {
    return `1px solid ${T.border1}`;
  },
  minWidth: "140px",
  textAlign: "center",
  fontSize: "12px",
  fontWeight: "500",
  get color() {
    return T.textPrimary;
  },
  boxShadow: "none",
  fontFamily: T.fontUI,
};
export const mathBox = Object.defineProperties(
  { ...nodeBox },
  Object.getOwnPropertyDescriptors(nodeBox),
);
export const stateCircle = {
  get background() {
    return T.bg4;
  },
  get border() {
    return `1.5px solid ${T.purple}`;
  },
  borderRadius: "50%",
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  justifyContent: "center",
};

export const deleteBtnStyle = {
  position: "absolute",
  top: "-8px",
  right: "-8px",
  get background() {
    return legacyTheme === "dark" ? "#3A1D19" : "#FBEDEA";
  },
  get color() {
    return T.red;
  },
  get border() {
    return `1px solid ${T.red}44`;
  },
  borderRadius: "50%",
  width: "20px",
  height: "20px",
  cursor: "pointer",
  fontSize: "12px",
  lineHeight: "1",
  zIndex: 999,
  pointerEvents: "all",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
};

export const GLOBAL_CSS = ""; // Shared styles now live in workbench/theme.css.
