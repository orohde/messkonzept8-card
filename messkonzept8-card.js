/*
 * Messkonzept 8 Card for Home Assistant
 *
 * Power flow for a cascaded two-meter setup (German "Messkonzept 8" / Kaskadenmessung):
 *   grid ── Z1 ──┬── heat pump
 *                └── Z2 ──┬── PV, battery
 *                         └── household and further consumers
 *
 * Sign convention inside the card: Z1 and Z2 positive = power flows from the grid
 * towards the house, battery positive = discharging. Sensors with the opposite
 * sign can be flipped per entry with "invert".
 *
 * License: MIT
 */

const VERSION = "2026.12.09";

const W = 620;
const H = 440;
const Y_TOP = 100;
const Y_MID = 225;
const Y_BOT = 350;

const X_GRID = 42;
const X_Z1 = 109;
const X_A = 186;
const X_Z2 = 266;
const X_PV = 362;
const X_BAT = 458;
const X_HOME = 566;
const R_HOME = 38;
const METER_W = 50;
const METER_H = 44;

/* Bis zu dieser Breite wächst die Grafik im Ganzen, darüber nur noch in die Breite */
const BASE_WIDTH = 820;
const MAX_STRETCH = 2;

/* Lage der Elemente; s > 1 zieht die Abstände auseinander, die Elemente bleiben gleich groß */
function layout(s) {
  const width = Math.round(W * s);
  const k = (width - X_GRID - (W - X_HOME)) / (X_HOME - X_GRID);
  const fx = (x) => Math.round(X_GRID + (x - X_GRID) * k);
  return { W: width, k, fx, grid: X_GRID, z1: fx(X_Z1), a: fx(X_A), z2: fx(X_Z2), pv: fx(X_PV), bat: fx(X_BAT), home: fx(X_HOME) };
}

const DEFAULTS = {
  title: "",
  kilo_threshold: 1000,
  max_power: 10000,
  min_power: 15,
  show_stats: true,
  stretch: true,
  grid: { icon: "mdi:transmission-tower" },
  z1: { name: "Z1", caption: "" },
  z2: { name: "Z2", caption: "" },
  pv: { icon: "mdi:solar-power" },
  battery: {},
  heat_pump: { icon: "mdi:heat-pump" },
  home: { icon: "mdi:home" },
  zones: {},
  consumers: [],
  colors: {
    grid: "#488fc2",
    export: "#8353d1",
    pv: "#ff9800",
    battery: "#4db6ac",
    heat_pump: "#a45fd6",
    home: "#5fb4e8",
  },
};

/* Texte: Deutsch, sonst Englisch */
const I18N = {
  de: {
    grid: "Netz", battery: "Batterie", heat_pump: "Wärmepumpe", home: "Haushalt", pv: "PV",
    import: "Bezug", export: "Einspeisung", today: "Heute", charging: "lädt", discharging: "entlädt",
    stat_total: "Verbrauch gesamt", stat_autarky: "Autarkie jetzt", stat_own: "{name} aus eigenem Strom", stat_self: "PV selbst genutzt",
    config_missing: "Konfiguration fehlt",
    description: "Leistungsfluss einer Zählerkaskade (Messkonzept 8): Netz, Z1, Wärmepumpe, Z2, PV, Batterie und Verbraucher.",
    labels: {
      title: "Überschrift (optional)",
      entity: "Sensor (Leistung)",
      invert: "Vorzeichen umkehren",
      name: "Bezeichnung",
      caption: "Zeile unter dem Zähler (z. B. Lieferant)",
      soc: "Sensor Ladestand (%)",
      import_today: "Sensor Netzbezug heute (kWh, optional)",
      export_today: "Sensor Einspeisung heute (kWh, optional)",
      icon: "Symbol",
      color: "Farbe (z. B. #d4c645)",
      a: "Bereich zwischen Z1 und Z2",
      b: "Bereich hinter Z2",
      kilo_threshold: "Ab wie viel Watt in kW anzeigen",
      max_power: "Leistung für volle Linienstärke (W)",
      min_power: "Darunter gilt ein Wert als null (W)",
      show_stats: "Kennzahlen unter der Grafik zeigen",
      stretch: "Breite Karten ganz ausfüllen",
    },
    helper_invert: "Die Karte erwartet: Zähler positiv = Bezug aus dem Netz, Batterie positiv = Entladen.",
    sec_z1: "Zähler Z1 (Netzanschluss)",
    sec_grid: "Netz (Tagesmengen)",
    sec_z2: "Zähler Z2 (Haushalt, dahinter PV und Batterie)",
    sec_heat_pump: "Wärmepumpe (zwischen Z1 und Z2)",
    sec_pv: "PV-Anlage",
    sec_battery: "Batterie",
    sec_zones: "Beschriftung der Bereiche",
    sec_display: "Darstellung",
    consumers_head: "Weitere Verbraucher hinter Z2",
    consumers_hint: "Zum Beispiel Ladeboxen. Alles, was hier nicht einzeln steht, zählt zum Haushalt.",
    consumer_add: "Verbraucher hinzufügen",
    consumer_remove: "Entfernen",
  },
  en: {
    grid: "Grid", battery: "Battery", heat_pump: "Heat pump", home: "Household", pv: "PV",
    import: "Import", export: "Export", today: "Today", charging: "charging", discharging: "discharging",
    stat_total: "Total consumption", stat_autarky: "Self-sufficiency now", stat_own: "{name} from own power", stat_self: "PV self-consumed",
    config_missing: "Configuration missing",
    description: "Power flow for a two-meter cascade: grid, Z1, heat pump, Z2, PV, battery and consumers.",
    labels: {
      title: "Title (optional)",
      entity: "Sensor (power)",
      invert: "Invert sign",
      name: "Name",
      caption: "Line below the meter (e.g. supplier)",
      soc: "State of charge sensor (%)",
      import_today: "Sensor grid import today (kWh, optional)",
      export_today: "Sensor grid export today (kWh, optional)",
      icon: "Icon",
      color: "Color (e.g. #d4c645)",
      a: "Area between Z1 and Z2",
      b: "Area behind Z2",
      kilo_threshold: "Show kW from this many watts",
      max_power: "Power for full line width (W)",
      min_power: "Values below count as zero (W)",
      show_stats: "Show key figures below the diagram",
      stretch: "Fill wide cards completely",
    },
    helper_invert: "The card expects: meter positive = import from the grid, battery positive = discharging.",
    sec_z1: "Meter Z1 (grid connection)",
    sec_grid: "Grid (daily totals)",
    sec_z2: "Meter Z2 (household, with PV and battery behind it)",
    sec_heat_pump: "Heat pump (between Z1 and Z2)",
    sec_pv: "PV system",
    sec_battery: "Battery",
    sec_zones: "Area labels",
    sec_display: "Appearance",
    consumers_head: "Further consumers behind Z2",
    consumers_hint: "For example wallboxes. Everything not listed here counts as household.",
    consumer_add: "Add consumer",
    consumer_remove: "Remove",
  },
};

function langOf(hass) {
  const lang = (hass && hass.locale && hass.locale.language) || document.documentElement.lang || navigator.language || "en";
  return String(lang).toLowerCase().startsWith("de") ? "de" : "en";
}

const CONSUMER_COLORS = ["#d4c645", "#c04fb0", "#4fc0a8", "#e07a4f", "#7f9cf5", "#9ccc65"];
const NEUTRAL = "#8a8a8a";

function hexToRgb(hex) {
  let h = String(hex || "").trim().replace("#", "");
  if (h.length === 3) h = h.split("").map((c) => c + c).join("");
  const n = parseInt(h, 16);
  if (h.length !== 6 || Number.isNaN(n)) return [138, 138, 138];
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/* Mischfarbe aus [[farbe, gewicht], …]; ohne Gewicht neutral */
function blend(parts) {
  let sum = 0;
  const acc = [0, 0, 0];
  for (const [color, weight] of parts) {
    if (!(weight > 0)) continue;
    const rgb = hexToRgb(color);
    acc[0] += rgb[0] * weight;
    acc[1] += rgb[1] * weight;
    acc[2] += rgb[2] * weight;
    sum += weight;
  }
  if (sum <= 0) return NEUTRAL;
  return "#" + acc.map((v) => Math.round(v / sum).toString(16).padStart(2, "0")).join("");
}

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;
const isHex = (v) => typeof v === "string" && HEX.test(v);

function merge(config, lang) {
  const tx = I18N[lang] || I18N.en;
  const c = { ...DEFAULTS, ...config };
  for (const key of ["grid", "z1", "z2", "pv", "battery", "heat_pump", "home", "zones", "colors"]) {
    c[key] = { ...DEFAULTS[key], ...(config[key] || {}) };
  }
  for (const key of ["grid", "battery", "heat_pump", "home", "pv"]) {
    if (!c[key].name) c[key].name = tx[key];
  }
  if (!c.zones.a) c.zones.a = tx.heat_pump;
  if (!c.zones.b) c.zones.b = tx.home;
  c.tx = tx;
  /* Farben landen in style-Attributen: nur Hex-Werte zulassen, sonst Standard */
  for (const key of Object.keys(c.colors)) {
    if (!isHex(c.colors[key])) c.colors[key] = DEFAULTS.colors[key];
    if (c.colors[key] === undefined) delete c.colors[key];
  }
  c.consumers = (config.consumers || [])
    .filter((x) => x && typeof x === "object")
    .map((x) => {
      const k = { ...x };
      if (!isHex(k.color)) delete k.color;
      return k;
    });
  for (const key of ["kilo_threshold", "max_power", "min_power"]) {
    const n = Number(c[key]);
    c[key] = Number.isFinite(n) && n >= 0 ? n : DEFAULTS[key];
  }
  if (c.max_power <= 0) c.max_power = DEFAULTS.max_power;
  return c;
}

function esc(text) {
  return String(text == null ? "" : text).replace(/[&<>"]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch]));
}

const pctY = (y) => ((y / H) * 100).toFixed(3) + "%";

const STYLE = `
  :host { display: block; }
  .wrap { padding: 12px 12px 10px; }
  .title { font-size: 1.1rem; font-weight: 500; color: var(--primary-text-color, #e1e1e1); padding: 2px 4px 8px; }
  .stage { position: relative; width: 100%; margin: 0 auto; container-type: inline-size; }
  .stage > svg { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; }
  .u { --u: calc(100cqw / var(--w)); }

  .zone { stroke-width: 1; stroke-dasharray: 4 5; }
  .base { fill: none; stroke: var(--divider-color, rgba(255,255,255,0.14)); stroke-width: 2; stroke-linecap: round; }
  .glow { fill: none; stroke-linecap: round; opacity: 0.32; transition: stroke 0.6s, stroke-width 0.6s; }
  .dots { fill: none; stroke-linecap: round; stroke-dasharray: 0 22; animation: mk8flow 1.5s linear infinite; transition: stroke 0.6s; }
  @keyframes mk8flow { from { stroke-dashoffset: 22; } to { stroke-dashoffset: 0; } }
  @media (prefers-reduced-motion: reduce) { .dots { animation: none; } }
  .junction { fill: var(--secondary-text-color, #9b9b9b); }
  .disc { stroke: none; }
  .ring-bg { fill: none; stroke: var(--divider-color, rgba(255,255,255,0.14)); stroke-width: 3; }
  .ring { fill: none; stroke-width: 3; stroke-linecap: butt; transition: stroke-dasharray 0.6s, stroke-dashoffset 0.6s, stroke 0.6s; }
  .meter { stroke-width: 2; transition: stroke 0.6s; }
  .meter-screen { fill: rgba(0,0,0,0.28); }

  .node, .label, .meter-text, .caption, .zone-label { position: absolute; transform: translate(-50%, -50%); color: var(--primary-text-color, #e1e1e1); }
  .node { display: flex; flex-direction: column; align-items: center; justify-content: center; border-radius: 50%; cursor: pointer; gap: calc(var(--u) * 1); }
  .node ha-icon { --mdc-icon-size: calc(var(--u) * 22); display: flex; transition: color 0.6s; }
  .node .v { font-size: calc(var(--u) * 12.5); font-weight: 500; white-space: nowrap; line-height: 1.1; }
  .node.small ha-icon { --mdc-icon-size: calc(var(--u) * 16); }
  .node.small .v { font-size: calc(var(--u) * 10); }
  .label { font-size: calc(var(--u) * 11.5); color: var(--secondary-text-color, #9b9b9b); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; text-align: center; line-height: 1.2; }
  .label b { color: var(--primary-text-color, #e1e1e1); font-weight: 500; }
  .meter-text { display: flex; flex-direction: column; align-items: center; cursor: pointer; line-height: 1.15; }
  .meter-text .n { font-size: calc(var(--u) * 9); font-weight: 700; letter-spacing: 0.06em; color: var(--secondary-text-color, #9b9b9b); }
  .meter-text .v { font-size: calc(var(--u) * 11); font-weight: 600; white-space: nowrap; font-variant-numeric: tabular-nums; }
  .caption { font-size: calc(var(--u) * 9.5); color: var(--secondary-text-color, #9b9b9b); white-space: nowrap; text-align: center; }
  .zone-label { font-size: calc(var(--u) * 9); font-weight: 600; letter-spacing: 0.1em; text-transform: uppercase; text-align: center; opacity: 0.85; line-height: 1.25; }

  .today { position: absolute; display: grid; grid-template-columns: auto auto; column-gap: calc(var(--u) * 7); row-gap: calc(var(--u) * 1.5);
           font-size: calc(var(--u) * 9.5); line-height: 1.2; white-space: nowrap; color: var(--secondary-text-color, #9b9b9b); }
  .today .h { grid-column: 1 / 3; font-size: calc(var(--u) * 8.5); font-weight: 600; letter-spacing: 0.1em; text-transform: uppercase; opacity: 0.85; }
  .today .row { display: contents; cursor: pointer; }
  .today .k::before { content: ""; display: inline-block; width: calc(var(--u) * 6); height: calc(var(--u) * 6); border-radius: 50%;
                      margin-right: calc(var(--u) * 4); background: var(--dot); }
  .today b { color: var(--primary-text-color, #e1e1e1); font-weight: 600; text-align: right; font-variant-numeric: tabular-nums; }

  .stats { display: flex; flex-wrap: wrap; gap: 6px; padding: 6px 2px 0; }
  .chip { display: flex; align-items: baseline; gap: 6px; padding: 4px 10px; border-radius: 999px; font-size: 0.8rem;
          background: var(--secondary-background-color, rgba(255,255,255,0.06)); color: var(--secondary-text-color, #9b9b9b); }
  .chip b { color: var(--primary-text-color, #e1e1e1); font-weight: 600; font-variant-numeric: tabular-nums; }
`;

class Messkonzept8Card extends HTMLElement {
  static getConfigElement() {
    return document.createElement("messkonzept8-card-editor");
  }

  static getStubConfig() {
    return {
      z1: { entity: "" },
      z2: { entity: "" },
      pv: { entity: "" },
      battery: { entity: "", soc: "" },
      heat_pump: { entity: "" },
      consumers: [],
    };
  }

  setConfig(config) {
    this._lang = langOf(this._hass);
    if (!config || typeof config !== "object") throw new Error(I18N[this._lang].config_missing);
    this._raw = config;
    this._config = merge(config, this._lang);
    this._build();
    this._last = null;
    if (this._hass) this._update();
  }

  set hass(hass) {
    this._hass = hass;
    if (!this._config) return;
    const lang = langOf(hass);
    if (lang !== this._lang) {
      this._lang = lang;
      this._config = merge(this._raw, lang);
      this._build();
      this._last = null;
    }
    const key = this._watched.map((id) => hass.states[id]);
    if (this._last && key.length === this._last.length && key.every((s, i) => s === this._last[i])) return;
    this._last = key;
    this._update();
  }

  connectedCallback() {
    if (this._observer || typeof ResizeObserver === "undefined") return;
    this._observer = new ResizeObserver((entries) => {
      const width = entries[0].contentRect.width - 24;
      if (!(width > 0)) return;
      /* in Zwanzigstel-Schritten, damit nicht jedes Pixel einen Neuaufbau auslöst */
      const s = Math.min(MAX_STRETCH, Math.max(1, Math.ceil((width / BASE_WIDTH) * 20) / 20));
      if (s === (this._stretch || 1)) return;
      this._stretch = s;
      if (!this._config || !this._config.stretch) return;
      this._build();
      this._last = null;
      if (this._hass) this._update();
    });
    this._observer.observe(this);
  }

  disconnectedCallback() {
    if (this._observer) this._observer.disconnect();
    this._observer = null;
  }

  getCardSize() {
    return 7;
  }

  getGridOptions() {
    return { columns: "full", min_columns: 9, rows: "auto" };
  }

  /* ---------- Aufbau (einmal je Konfiguration) ---------- */

  _build() {
    const c = this._config;
    if (!this.shadowRoot) this.attachShadow({ mode: "open" });

    const s = c.stretch ? this._stretch || 1 : 1;
    const g = layout(s);
    this._g = g;
    const pctX = (x) => ((x / g.W) * 100).toFixed(3) + "%";
    const consLeft = g.fx(344);
    const consRight = g.W - 32;

    const hasPv = !!c.pv.entity;
    const hasBat = !!c.battery.entity;
    const n = c.consumers.length;

    /* Lage der Verbraucher unter der Haushalts-Schiene */
    const cons = c.consumers.map((cfg, i) => {
      let x;
      let tap;
      let r = 34;
      if (n === 1) x = tap = g.pv;
      else if (n === 2) x = tap = i === 0 ? g.pv : g.bat;
      else {
        const span = (consRight - consLeft) / (n - 1);
        x = Math.round(consLeft + span * i);
        tap = Math.round(consLeft + ((g.fx(510) - consLeft) / (n - 1)) * i);
        r = Math.max(16, Math.min(34, span / 2 - 6));
      }
      return { cfg, id: "c" + i, x, tap, r, color: cfg.color || CONSUMER_COLORS[i % CONSUMER_COLORS.length] };
    });
    this._cons = cons;

    /* Abgänge an der Schiene: Einspeiser oben, Verbraucher unten */
    const taps = [];
    if (hasPv) taps.push({ x: g.pv, id: "pv" });
    if (hasBat) taps.push({ x: g.bat, id: "bat" });
    cons.forEach((k) => taps.push({ x: k.tap, id: k.id }));
    const xs = [...new Set(taps.map((t) => Math.round(t.x)))].sort((a, b) => a - b);
    this._busPoints = [(g.z2 + METER_W / 2), ...xs, (g.home - R_HOME)];
    this._taps = taps;

    const segs = [];
    const seg = (id, d) => segs.push({ id, d });
    seg("grid", `M${g.grid + 30},${Y_MID} H${g.z1 - METER_W / 2}`);
    seg("z1a", `M${g.z1 + METER_W / 2},${Y_MID} H${g.a}`);
    seg("wp", `M${g.a},${Y_MID} V${Y_BOT - 34}`);
    seg("az2", `M${g.a},${Y_MID} H${g.z2 - METER_W / 2}`);
    for (let i = 0; i < this._busPoints.length - 1; i++) {
      seg("bus" + i, `M${this._busPoints[i]},${Y_MID} H${this._busPoints[i + 1]}`);
    }
    if (hasPv) seg("pv", `M${g.pv},${Y_TOP + 34} V${Y_MID}`);
    if (hasBat) seg("bat", `M${g.bat},${Y_TOP + 34} V${Y_MID}`);
    cons.forEach((k) => {
      const yEnd = Y_BOT - k.r;
      if (Math.abs(k.x - k.tap) < 1) seg(k.id, `M${k.tap},${Y_MID} V${yEnd}`);
      else seg(k.id, `M${k.tap},${Y_MID} C${k.tap},${Y_MID + 70} ${k.x},${Y_MID + 45} ${k.x},${yEnd}`);
    });

    const nodes = [
      { id: "grid", x: g.grid, y: Y_MID, r: 30, icon: c.grid.icon, color: c.colors.grid, label: "below", entity: c.z1.entity },
      { id: "wp", x: g.a, y: Y_BOT, r: 34, icon: c.heat_pump.icon, color: c.colors.heat_pump, label: "below", entity: c.heat_pump.entity, mix: true },
      { id: "home", x: g.home, y: Y_MID, r: R_HOME, icon: c.home.icon, color: c.colors.home, label: "below", entity: c.z2.entity, mix: true },
    ];
    if (hasPv) nodes.push({ id: "pv", x: g.pv, y: Y_TOP, r: 34, icon: c.pv.icon, color: c.colors.pv, label: "above", entity: c.pv.entity });
    if (hasBat) nodes.push({ id: "bat", x: g.bat, y: Y_TOP, r: 34, icon: "mdi:battery", color: c.colors.battery, label: "above", entity: c.battery.soc || c.battery.entity, arc: true });
    cons.forEach((k) =>
      nodes.push({ id: k.id, x: k.x, y: Y_BOT, r: k.r, icon: k.cfg.icon || "mdi:power-plug", color: k.color, label: "below", entity: k.cfg.entity, mix: true, small: k.r < 28 })
    );
    this._nodes = nodes;

    const zoneA = c.colors.heat_pump;
    const zoneB = c.colors.home;
    const zax = g.fx(142);
    const zaw = g.fx(230) - zax;
    const zbx = g.fx(302);
    const zbw = g.W - 8 - zbx;
    const junctionXs = [g.a, ...xs];

    const ringSvg = (nd) => {
      const base = `<circle class="disc" cx="${nd.x}" cy="${nd.y}" r="${nd.r}" style="fill: color-mix(in srgb, ${nd.color} 9%, var(--card-background-color, #1c1c1c))"/>
        <circle class="ring-bg" cx="${nd.x}" cy="${nd.y}" r="${nd.r}"/>`;
      const arc = (part) =>
        `<circle class="ring" data-ring="${nd.id}-${part}" cx="${nd.x}" cy="${nd.y}" r="${nd.r}" pathLength="100" stroke-dasharray="0 100" transform="rotate(-90 ${nd.x} ${nd.y})"/>`;
      const arcs = nd.mix ? arc("grid") + arc("pv") + arc("battery") : arc("own");
      return `<g data-node-g="${nd.id}">${base}${arcs}</g>`;
    };

    const meterSvg = (id, x) =>
      `<rect class="meter" data-meter="${id}" x="${x - METER_W / 2}" y="${Y_MID - METER_H / 2}" width="${METER_W}" height="${METER_H}" rx="9"
         style="fill: var(--card-background-color, #1c1c1c)"/>
       <rect class="meter-screen" x="${x - METER_W / 2 + 4}" y="${Y_MID - 2}" width="${METER_W - 8}" height="${METER_H / 2 - 3}" rx="4"/>`;

    const svg = `
      <svg viewBox="0 0 ${g.W} ${H}" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
        <rect class="zone" x="${zax}" y="14" width="${zaw}" height="412" rx="16"
          style="fill: color-mix(in srgb, ${zoneA} 7%, transparent); stroke: color-mix(in srgb, ${zoneA} 40%, transparent)"/>
        <rect class="zone" x="${zbx}" y="14" width="${zbw}" height="412" rx="16"
          style="fill: color-mix(in srgb, ${zoneB} 6%, transparent); stroke: color-mix(in srgb, ${zoneB} 38%, transparent)"/>
        ${segs.map((s) => `<path class="base" d="${s.d}"/>`).join("")}
        ${segs.map((s) => `<g data-seg="${s.id}" style="display:none"><path class="glow" d="${s.d}"/><path class="dots" d="${s.d}"/></g>`).join("")}
        ${junctionXs.map((x) => `<circle class="junction" cx="${x}" cy="${Y_MID}" r="3.2"/>`).join("")}
        ${meterSvg("z1", g.z1)}
        ${meterSvg("z2", g.z2)}
        ${nodes.map(ringSvg).join("")}
      </svg>`;

    const nodeHtml = (nd) => {
      const labelY = nd.label === "above" ? nd.y - nd.r - 13 : nd.y + nd.r + 13;
      const maxW = nd.id.startsWith("c") && this._cons.length > 2 ? ((consRight - consLeft) / (this._cons.length - 1)) - 4 : Math.round(96 * g.k);
      return `
        <div class="node u${nd.small ? " small" : ""}" data-node="${nd.id}" data-entity="${esc(nd.entity || "")}"
             style="left:${pctX(nd.x)};top:${pctY(nd.y)};width:${pctX(nd.r * 2)};height:${pctY(nd.r * 2)}">
          <ha-icon icon="${esc(nd.icon)}" style="color:${nd.color}"></ha-icon>
          <span class="v">–</span>
        </div>
        <div class="label u" data-label="${nd.id}" style="left:${pctX(nd.x)};top:${pctY(labelY)};max-width:${pctX(maxW)}"></div>`;
    };

    /* Tagesmengen am Netzanschluss, links unter dem Netz-Kreis */
    const todayRow = (key, text, color) =>
      c.grid[key]
        ? `<div class="row" data-entity="${esc(c.grid[key])}"><span class="k" style="--dot:${color}">${text}</span><b data-today="${key}">–</b></div>`
        : "";
    const todayRows = todayRow("import_today", esc(c.tx.import), c.colors.grid) + todayRow("export_today", esc(c.tx.export), c.colors.export);
    const todayHtml = todayRows
      ? `<div class="today u" style="left:${pctX(12)};top:${pctY(Y_MID + 68)}"><span class="h">${esc(c.tx.today)}</span>${todayRows}</div>`
      : "";

    const meterHtml = (id, x, cfg) => `
      <div class="meter-text u" data-meter-text="${id}" data-entity="${esc(cfg.entity || "")}" style="left:${pctX(x)};top:${pctY(Y_MID)}">
        <span class="n">${esc(cfg.name)}</span><span class="v">–</span>
      </div>
      ${cfg.caption ? `<div class="caption u" style="left:${pctX(x)};top:${pctY(Y_MID + METER_H / 2 + 12)}">${esc(cfg.caption)}</div>` : ""}`;

    this.shadowRoot.innerHTML = `
      <style>${STYLE}</style>
      <ha-card>
        <div class="wrap">
          ${c.title ? `<div class="title">${esc(c.title)}</div>` : ""}
          <div class="stage" style="--w:${g.W};aspect-ratio:${g.W} / ${H};max-width:${Math.round(BASE_WIDTH * s)}px">
            ${svg}
            <div class="zone-label u" style="left:${pctX(zax + zaw / 2)};top:${pctY(36)};max-width:${pctX(zaw - 8)};color:${zoneA}">${esc(c.zones.a)}</div>
            <div class="zone-label u" style="left:${pctX(zbx + zbw / 2)};top:${pctY(30)};max-width:${pctX(zbw - 20)};color:${zoneB}">${esc(c.zones.b)}</div>
            ${meterHtml("z1", g.z1, c.z1)}
            ${meterHtml("z2", g.z2, c.z2)}
            ${nodes.map(nodeHtml).join("")}
            ${todayHtml}
          </div>
          ${c.show_stats ? `<div class="stats"></div>` : ""}
        </div>
      </ha-card>`;

    const root = this.shadowRoot;
    this._seg = {};
    root.querySelectorAll("[data-seg]").forEach((g) => {
      this._seg[g.dataset.seg] = { g, glow: g.querySelector(".glow"), dots: g.querySelector(".dots") };
    });
    root.querySelectorAll("[data-entity]").forEach((el) => {
      el.addEventListener("click", () => {
        const entityId = el.dataset.entity;
        if (!entityId) return;
        this.dispatchEvent(new CustomEvent("hass-more-info", { detail: { entityId }, bubbles: true, composed: true }));
      });
    });

    const ids = [c.z1.entity, c.z2.entity, c.pv.entity, c.battery.entity, c.battery.soc, c.heat_pump.entity, c.grid.import_today, c.grid.export_today];
    c.consumers.forEach((k) => ids.push(k.entity));
    this._watched = ids.filter(Boolean);
  }

  /* ---------- Werte ---------- */

  _watts(cfg) {
    if (!cfg || !cfg.entity || !this._hass) return null;
    const st = this._hass.states[cfg.entity];
    if (!st) return null;
    const n = parseFloat(st.state);
    if (!Number.isFinite(n)) return null;
    const unit = String((st.attributes && st.attributes.unit_of_measurement) || "W").toLowerCase();
    let w = unit === "kw" ? n * 1000 : unit === "mw" ? n * 1e6 : n;
    if (cfg.invert) w = -w;
    return w;
  }

  _fmt(w) {
    if (w == null) return "–";
    const lang = (this._hass && this._hass.locale && this._hass.locale.language) || "de";
    const a = Math.abs(w);
    if (a >= this._config.kilo_threshold) {
      return new Intl.NumberFormat(lang, { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(a / 1000) + " kW";
    }
    return new Intl.NumberFormat(lang, { maximumFractionDigits: 0 }).format(Math.round(a)) + " W";
  }

  /* Energiemenge eines Sensors (Wh, kWh, MWh) als kWh-Text */
  _energy(entityId) {
    const st = entityId && this._hass ? this._hass.states[entityId] : null;
    const n = st ? parseFloat(st.state) : NaN;
    if (!Number.isFinite(n)) return "–";
    const unit = String((st.attributes && st.attributes.unit_of_measurement) || "kWh").toLowerCase();
    const kwh = unit === "wh" ? n / 1000 : unit === "mwh" ? n * 1000 : n;
    const lang = (this._hass.locale && this._hass.locale.language) || "de";
    const digits = Math.abs(kwh) >= 100 ? 0 : 1;
    return new Intl.NumberFormat(lang, { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(kwh) + " kWh";
  }

  _pct(x) {
    return x == null ? "–" : Math.round(Math.max(0, Math.min(1, x)) * 100) + " %";
  }

  _q(sel) {
    return this.shadowRoot.querySelector(sel);
  }

  _flow(id, watts, color) {
    const s = this._seg[id];
    if (!s) return;
    const a = Math.abs(watts || 0);
    if (a < this._config.min_power) {
      s.g.style.display = "none";
      return;
    }
    const k = Math.sqrt(Math.min(1, a / this._config.max_power));
    s.g.style.display = "";
    s.glow.style.stroke = color;
    s.glow.style.strokeWidth = (2.5 + 5 * k).toFixed(1);
    s.dots.style.stroke = color;
    s.dots.style.strokeWidth = (4 + 3 * k).toFixed(1);
    s.dots.style.animationDuration = (2.4 - 1.9 * k).toFixed(1) + "s";
    s.dots.style.animationDirection = watts < 0 ? "reverse" : "normal";
  }

  _node(id, text, active, glowColor) {
    const el = this._q(`[data-node="${id}"]`);
    if (!el) return;
    el.querySelector(".v").textContent = text;
    el.style.opacity = active ? "1" : "0.6";
    const g = this._q(`[data-node-g="${id}"]`);
    if (g) g.style.filter = active && glowColor ? `drop-shadow(0 0 5px ${glowColor}88)` : "";
  }

  _label(id, html) {
    const el = this._q(`[data-label="${id}"]`);
    if (el) el.innerHTML = html;
  }

  /* Ring aus Anteilen: parts = [[name, farbe, anteil 0..1], …] */
  _ring(id, parts) {
    let offset = 0;
    for (const [name, color, share] of parts) {
      const el = this._q(`[data-ring="${id}-${name}"]`);
      if (!el) continue;
      const len = Math.max(0, Math.min(1, share || 0)) * 100;
      el.style.stroke = color;
      el.setAttribute("stroke-dasharray", `${len.toFixed(2)} ${(100 - len).toFixed(2)}`);
      el.setAttribute("stroke-dashoffset", (-offset).toFixed(2));
      offset += len;
    }
  }

  _update() {
    const c = this._config;
    if (!this._hass || !this._seg) return;
    const col = c.colors;
    const min = c.min_power;
    const pos = (x) => Math.max(0, x || 0);

    let g = this._watts(c.z1);
    let h = this._watts(c.z2);
    let wp = this._watts(c.heat_pump);
    const pvRaw = this._watts(c.pv);
    const batRaw = this._watts(c.battery);
    const pv = pos(pvRaw);
    const b = batRaw || 0;
    const loads = this._cons.map((k) => {
      const w = this._watts(k.cfg);
      return { k, raw: w, w: pos(w) };
    });

    /* Fehlt einer der drei Werte der Kaskade, ergibt er sich aus den anderen */
    if (wp == null && g != null && h != null) wp = Math.max(0, g - h);
    else if (h == null && g != null && wp != null) h = g - wp;
    else if (g == null && h != null && wp != null) g = h + wp;
    if (wp != null) wp = pos(wp);
    const G = g || 0;
    const Hh = h || 0;
    const WP = wp || 0;

    /* Woraus besteht der Strom hinter Z2? */
    const supGrid = pos(Hh);
    const supPv = pv;
    const supBat = pos(b);
    const supAll = supGrid + supPv + supBat;
    const colorB = blend([[col.grid, supGrid], [col.pv, supPv], [col.battery, supBat]]);
    const colorOwn = blend([[col.pv, supPv], [col.battery, supBat]]);
    const shareB = supAll > 0 ? { grid: supGrid / supAll, pv: supPv / supAll, battery: supBat / supAll } : { grid: 0, pv: 0, battery: 0 };

    /* Woraus besteht der Strom der Wärmepumpe (zwischen Z1 und Z2)? */
    const aGrid = pos(G);
    const aOwn = pos(-Hh);
    const aAll = aGrid + aOwn;
    const ownAll = supPv + supBat;
    const colorA = blend([[col.grid, aGrid], [colorOwn, aOwn]]);
    const shareA =
      aAll > 0
        ? {
            grid: aGrid / aAll,
            pv: (aOwn / aAll) * (ownAll > 0 ? supPv / ownAll : 1),
            battery: (aOwn / aAll) * (ownAll > 0 ? supBat / ownAll : 0),
          }
        : { grid: 0, pv: 0, battery: 0 };

    /* Schiene hinter Z2: Fluss je Abschnitt nach der Knotenregel */
    const inject = {};
    const add = (x, w) => {
      const key = Math.round(x);
      inject[key] = (inject[key] || 0) + w;
    };
    if (c.pv.entity) add(this._g.pv, pv);
    if (c.battery.entity) add(this._g.bat, b);
    loads.forEach((l) => add(l.k.tap, -l.w));
    let f = Hh;
    for (let i = 0; i < this._busPoints.length - 1; i++) {
      if (i > 0) f += inject[Math.round(this._busPoints[i])] || 0;
      this._flow("bus" + i, f, f < 0 ? colorOwn : colorB);
    }
    const home = h == null ? null : Math.max(0, f);

    /* Leitungen */
    const gridColor = G >= 0 ? col.grid : colorOwn;
    this._flow("grid", G, gridColor);
    this._flow("z1a", G, gridColor);
    this._flow("az2", Hh, Hh >= 0 ? col.grid : colorOwn);
    this._flow("wp", WP, colorA);
    this._flow("pv", pv, col.pv);
    this._flow("bat", b, b >= 0 ? col.battery : colorB);
    loads.forEach((l) => this._flow(l.k.id, l.w, colorB));

    /* Zähler */
    const meter = (id, value, color) => {
      const t = this._q(`[data-meter-text="${id}"] .v`);
      if (t) t.textContent = this._fmt(value);
      const r = this._q(`[data-meter="${id}"]`);
      if (r) r.style.stroke = value != null && Math.abs(value) >= min ? color : "var(--divider-color, rgba(255,255,255,0.14))";
    };
    meter("z1", g, G >= 0 ? col.grid : col.export);
    meter("z2", h, Hh >= 0 ? col.grid : colorOwn);

    /* Knoten */
    const exporting = G < -min;
    const gridCol = exporting ? col.export : col.grid;
    this._node("grid", this._fmt(g), Math.abs(G) >= min, gridCol);
    this._ring("grid", [["own", gridCol, Math.abs(G) >= min ? 1 : 0]]);
    const gridIcon = this._q('[data-node="grid"] ha-icon');
    if (gridIcon) gridIcon.style.color = gridCol;
    this._label("grid", `${esc(c.grid.name)}${Math.abs(G) >= min ? ` · <b>${esc(exporting ? c.tx.export : c.tx.import)}</b>` : ""}`);
    for (const key of ["import_today", "export_today"]) {
      const el = this._q(`[data-today="${key}"]`);
      if (el) el.textContent = this._energy(c.grid[key]);
    }

    this._node("wp", this._fmt(wp), WP >= min, col.heat_pump);
    this._ring("wp", WP >= min ? [["grid", col.grid, shareA.grid], ["pv", col.pv, shareA.pv], ["battery", col.battery, shareA.battery]] : [["grid", col.grid, 0], ["pv", col.pv, 0], ["battery", col.battery, 0]]);
    this._label("wp", esc(c.heat_pump.name));

    const mixRing = (id, active) =>
      this._ring(id, [["grid", col.grid, active ? shareB.grid : 0], ["pv", col.pv, active ? shareB.pv : 0], ["battery", col.battery, active ? shareB.battery : 0]]);

    this._node("home", this._fmt(home), (home || 0) >= min, col.home);
    mixRing("home", (home || 0) >= min);
    this._label("home", esc(c.home.name));

    if (c.pv.entity) {
      this._node("pv", this._fmt(pvRaw == null ? null : pv), pv >= min, col.pv);
      this._ring("pv", [["own", col.pv, pv >= min ? 1 : 0]]);
      this._label("pv", esc(c.pv.name));
    }

    if (c.battery.entity) {
      const socState = c.battery.soc && this._hass.states[c.battery.soc];
      const soc = socState ? parseFloat(socState.state) : NaN;
      const hasSoc = Number.isFinite(soc);
      const charging = b < -min;
      const batCol = charging ? colorB : col.battery;
      this._node("bat", this._fmt(batRaw), Math.abs(b) >= min, col.battery);
      this._ring("bat", [["own", col.battery, hasSoc ? soc / 100 : Math.abs(b) >= min ? 1 : 0]]);
      const icon = this._q('[data-node="bat"] ha-icon');
      if (icon) {
        let name = "mdi:battery";
        if (hasSoc) {
          const step = Math.round(soc / 10) * 10;
          name = step <= 0 ? "mdi:battery-outline" : step >= 100 ? "mdi:battery" : `mdi:battery-${step}`;
        }
        if (icon.getAttribute("icon") !== name) icon.setAttribute("icon", name);
        icon.style.color = batCol;
      }
      const mode = Math.abs(b) < min ? "" : charging ? c.tx.charging : c.tx.discharging;
      const socText = hasSoc ? `<b>${Math.round(soc)}\u00a0%</b>` : "";
      const first = mode && hasSoc ? socText : esc(c.battery.name);
      const second = mode ? `<b>${esc(mode)}</b>` : socText;
      this._label("bat", second ? `${first} · ${second}` : first);
    }

    loads.forEach((l) => {
      this._node(l.k.id, this._fmt(l.raw == null ? null : l.w), l.w >= min, l.k.color);
      mixRing(l.k.id, l.w >= min);
      this._label(l.k.id, esc(l.k.cfg.name || ""));
    });

    /* Kennzahlen */
    const stats = this._q(".stats");
    if (stats) {
      const consumption = WP + (home || 0) + loads.reduce((s, l) => s + l.w, 0);
      const autarky = consumption >= min ? 1 - pos(G) / consumption : null;
      const wpOwn = WP >= min ? Math.min(WP, aOwn) / WP : null;
      const self = pv >= min ? 1 - Math.min(pv, pos(-G)) / pv : null;
      const chips = [
        [c.tx.stat_total, this._fmt(g == null && h == null ? null : consumption)],
        [c.tx.stat_autarky, this._pct(autarky)],
        [c.tx.stat_own.replace("{name}", c.heat_pump.name), this._pct(wpOwn)],
      ];
      if (c.pv.entity) chips.push([c.tx.stat_self, this._pct(self)]);
      stats.innerHTML = chips.map(([k, v]) => `<span class="chip">${esc(k)} <b>${esc(v)}</b></span>`).join("");
    }
  }
}

/* ---------- Einstellungsdialog ---------- */

const ENTITY = { selector: { entity: { domain: "sensor" } } };
const TEXT = { selector: { text: {} } };

const mainSchema = (tx) => [
  { name: "title", ...TEXT },
  {
    type: "expandable", name: "z1", title: tx.sec_z1, icon: "mdi:meter-electric",
    schema: [{ name: "entity", ...ENTITY }, { name: "invert", selector: { boolean: {} } }, { name: "name", ...TEXT }, { name: "caption", ...TEXT }],
  },
  {
    type: "expandable", name: "grid", title: tx.sec_grid, icon: "mdi:transmission-tower",
    schema: [{ name: "name", ...TEXT }, { name: "import_today", ...ENTITY }, { name: "export_today", ...ENTITY }],
  },
  {
    type: "expandable", name: "z2", title: tx.sec_z2, icon: "mdi:meter-electric-outline",
    schema: [{ name: "entity", ...ENTITY }, { name: "invert", selector: { boolean: {} } }, { name: "name", ...TEXT }, { name: "caption", ...TEXT }],
  },
  {
    type: "expandable", name: "heat_pump", title: tx.sec_heat_pump, icon: "mdi:heat-pump",
    schema: [{ name: "entity", ...ENTITY }, { name: "name", ...TEXT }, { name: "icon", selector: { icon: {} } }],
  },
  {
    type: "expandable", name: "pv", title: tx.sec_pv, icon: "mdi:solar-power",
    schema: [{ name: "entity", ...ENTITY }, { name: "name", ...TEXT }],
  },
  {
    type: "expandable", name: "battery", title: tx.sec_battery, icon: "mdi:battery",
    schema: [{ name: "entity", ...ENTITY }, { name: "invert", selector: { boolean: {} } }, { name: "soc", ...ENTITY }, { name: "name", ...TEXT }],
  },
  {
    type: "expandable", name: "zones", title: tx.sec_zones, icon: "mdi:label-outline",
    schema: [{ name: "a", ...TEXT }, { name: "b", ...TEXT }],
  },
  {
    type: "expandable", name: "", flatten: true, title: tx.sec_display, icon: "mdi:tune",
    schema: [
      { name: "kilo_threshold", selector: { number: { min: 0, max: 100000, step: 100, mode: "box" } } },
      { name: "max_power", selector: { number: { min: 100, max: 100000, step: 100, mode: "box" } } },
      { name: "min_power", selector: { number: { min: 0, max: 1000, step: 5, mode: "box" } } },
      { name: "show_stats", selector: { boolean: {} } },
      { name: "stretch", selector: { boolean: {} } },
    ],
  },
];

const CONSUMER_SCHEMA = [
  { name: "entity", ...ENTITY },
  { name: "name", ...TEXT },
  { name: "icon", selector: { icon: {} } },
  { name: "invert", selector: { boolean: {} } },
  { name: "color", ...TEXT },
];

class Messkonzept8CardEditor extends HTMLElement {
  setConfig(config) {
    this._config = { ...config };
    this._render();
  }

  set hass(hass) {
    this._hass = hass;
    if (this.shadowRoot) this.shadowRoot.querySelectorAll("ha-form").forEach((f) => (f.hass = hass));
  }

  _emit(config) {
    this._config = config;
    this.dispatchEvent(new CustomEvent("config-changed", { detail: { config }, bubbles: true, composed: true }));
  }

  _form(schema, data, onChange) {
    const form = document.createElement("ha-form");
    form.hass = this._hass;
    form.schema = schema;
    form.data = data;
    const tx = I18N[langOf(this._hass)];
    form.computeLabel = (s) => tx.labels[s.name] || s.title || s.name;
    form.computeHelper = (s) => (s.name === "invert" ? tx.helper_invert : "");
    form.addEventListener("value-changed", (ev) => {
      ev.stopPropagation();
      onChange(ev.detail.value);
    });
    return form;
  }

  _render() {
    const tx = I18N[langOf(this._hass)];
    if (!this.shadowRoot) {
      this.attachShadow({ mode: "open" });
      this.shadowRoot.innerHTML = `
        <style>
          .head { margin: 20px 0 8px; font-weight: 500; }
          .hint { color: var(--secondary-text-color); font-size: 0.9em; margin-bottom: 8px; }
          .consumer { border: 1px solid var(--divider-color); border-radius: 12px; padding: 12px; margin-bottom: 12px; }
          .row { display: flex; justify-content: flex-end; margin-top: 8px; }
          button { font: inherit; cursor: pointer; border-radius: 8px; padding: 8px 14px; border: 1px solid var(--divider-color);
                   background: transparent; color: var(--primary-color); }
          button.del { color: var(--error-color); }
        </style>
        <div class="main"></div>
        <div class="head">${tx.consumers_head}</div>
        <div class="hint">${tx.consumers_hint}</div>
        <div class="list"></div>
        <button class="add">${tx.consumer_add}</button>`;
      this.shadowRoot.querySelector(".add").addEventListener("click", () => {
        const consumers = [...(this._config.consumers || []), { entity: "", name: "", icon: "mdi:ev-station" }];
        this._emit({ ...this._config, consumers });
        this._render();
      });
    }

    const main = this.shadowRoot.querySelector(".main");
    if (!this._mainForm) {
      this._mainForm = this._form(mainSchema(tx), this._config, (value) => {
        this._emit({ ...value, type: this._config.type, consumers: this._config.consumers || [] });
      });
      main.appendChild(this._mainForm);
    } else {
      this._mainForm.data = this._config;
    }

    const list = this.shadowRoot.querySelector(".list");
    const consumers = this._config.consumers || [];
    if (list.children.length !== consumers.length) {
      list.innerHTML = "";
      consumers.forEach((_, index) => {
        const box = document.createElement("div");
        box.className = "consumer";
        const form = this._form(CONSUMER_SCHEMA, consumers[index], (value) => {
          const next = [...(this._config.consumers || [])];
          next[index] = value;
          this._emit({ ...this._config, consumers: next });
        });
        const row = document.createElement("div");
        row.className = "row";
        const del = document.createElement("button");
        del.className = "del";
        del.textContent = tx.consumer_remove;
        del.addEventListener("click", () => {
          const next = [...(this._config.consumers || [])];
          next.splice(index, 1);
          this._emit({ ...this._config, consumers: next });
          this._render();
        });
        row.appendChild(del);
        box.append(form, row);
        list.appendChild(box);
      });
    } else {
      [...list.querySelectorAll("ha-form")].forEach((form, index) => (form.data = consumers[index]));
    }
  }
}

if (!customElements.get("messkonzept8-card")) customElements.define("messkonzept8-card", Messkonzept8Card);
if (!customElements.get("messkonzept8-card-editor")) customElements.define("messkonzept8-card-editor", Messkonzept8CardEditor);

window.customCards = window.customCards || [];
if (!window.customCards.some((card) => card.type === "messkonzept8-card")) {
  window.customCards.push({
    type: "messkonzept8-card",
    name: "Messkonzept 8",
    description: I18N[langOf(null)].description,
    preview: false,
  });
}

console.info(`%c MESSKONZEPT-8-CARD %c ${VERSION} `, "background:#488fc2;color:#fff;border-radius:4px 0 0 4px", "background:#333;color:#fff;border-radius:0 4px 4px 0");
