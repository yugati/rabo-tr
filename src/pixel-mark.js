// <pixel-mark> — LED panel üzerinde yanıp sönen piksel logo (web bileşeni)
//
// Özellikler (attribute):
//   size         Panel genişliği. Sayı ise px, değilse CSS uzunluğu. Varsayılan 200
//   grid         Satırlar "/" ile ayrılır. 0 sönük, 1 ana renk, 2 vurgu rengi
//   gap-ratio    Hücreler arası boşluk, hücre boyutuna oranla. Varsayılan 0.08
//   cell-radius  Hücre köşe yarıçapı, hücre boyutuna oranla. 0.5 tam daire. Yalnızca shape="dot"
//   shape        "star" (varsayılan) ya da "dot"
//   show-off     Sönük hücreleri çiz
//   off-color    Sönük hücre rengi. Varsayılan #262626
//   color        Ana renk. Varsayılan #f4f4f2
//   accent       Vurgu rengi. Varsayılan #e4111b
//   bg           Panel arka planı. Varsayılan #151515. "none" çerçeveyi kaldırır
//   glow         Yanan hücrelere ışıma ekle
//   animate      Açılış sırası ve kırpışma
//   hint-size    "genişlik,yükseklik": çizim öncesi yer tutucu boyut, sayfa zıplamasın

const STAR_PATH =
  "M0 -50 A50 50 0 0 0 50 0 A50 50 0 0 0 0 50 A50 50 0 0 0 -50 0 A50 50 0 0 0 0 -50 Z";

const DEFAULT_GRID = "11110/10001/11110/10020/10002";

const STYLE = `
  :host { display: inline-block; line-height: 0; }
  .panel {
    display: grid;
    box-sizing: border-box;
    border-radius: 6%;
    background: var(--bg);
    box-shadow: inset 0 0 0 1px rgba(255,255,255,.06), 0 30px 80px -30px rgba(0,0,0,.9);
  }
  .panel.bare { background: none; box-shadow: none; padding: 0; }
  .cell { width: 100%; height: 100%; display: block; overflow: visible; }
  .cell path, .cell rect { fill: currentColor; }
  .off { color: var(--off); }
  .on  { color: var(--on);  --glow: var(--on-glow); }
  .acc { color: var(--acc); --glow: var(--acc-glow); }
  .glow .on, .glow .acc {
    filter: drop-shadow(0 0 .06em var(--glow)) drop-shadow(0 0 .16em var(--glow));
  }
  .animate .on, .animate .acc {
    opacity: 0;
    animation: boot .5s ease-out var(--boot, 0s) forwards;
  }
  .animate.live .on, .animate.live .acc {
    opacity: 1;
    animation: blink var(--dur, 3s) ease-in-out var(--delay, 0s) infinite;
  }
  @keyframes boot {
    0%   { opacity: 0; transform: scale(.6); }
    60%  { opacity: 1; transform: scale(1.08); }
    100% { opacity: 1; transform: scale(1); }
  }
  @keyframes blink {
    0%, 100% { opacity: 1; }
    38% { opacity: .95; }
    45% { opacity: .25; }
    52% { opacity: .9; }
    58% { opacity: .4; }
    65% { opacity: 1; }
  }
  @media (prefers-reduced-motion: reduce) {
    .animate .on, .animate .acc, .animate.live .on, .animate.live .acc {
      opacity: 1; animation: none;
    }
  }
`;

const SVG_NS = "http://www.w3.org/2000/svg";

function toLength(v, fallback) {
  if (v == null || v === "") return fallback;
  return /^\d+(\.\d+)?$/.test(v) ? `${v}px` : v;
}

function rgba(hex, a) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return hex;
  const n = parseInt(m[1], 16);
  return `rgba(${n >> 16}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
}

export class PixelMark extends HTMLElement {
  static observedAttributes = [
    "size", "grid", "gap-ratio", "cell-radius", "shape", "show-off",
    "off-color", "color", "accent", "bg", "glow", "animate", "hint-size",
  ];

  #root;
  #timer;

  constructor() {
    super();
    this.#root = this.attachShadow({ mode: "open" });
  }

  connectedCallback() {
    this.#applyHint();
    this.#render();
  }

  attributeChangedCallback() {
    if (this.isConnected) this.#render();
  }

  disconnectedCallback() {
    clearTimeout(this.#timer);
  }

  #flag(name) {
    const v = this.getAttribute(name);
    return v !== null && v !== "false" && v !== "0";
  }

  #applyHint() {
    const hint = this.getAttribute("hint-size");
    if (!hint) return;
    const [w, h] = hint.split(",").map((s) => s.trim());
    this.style.minWidth = toLength(w, "");
    this.style.minHeight = toLength(h || w, "");
  }

  #cell(kind, shape, radius) {
    const svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("viewBox", "-50 -50 100 100");
    svg.classList.add("cell", kind === 2 ? "acc" : kind === 1 ? "on" : "off");
    let el;
    if (shape === "dot") {
      el = document.createElementNS(SVG_NS, "rect");
      el.setAttribute("x", "-50");
      el.setAttribute("y", "-50");
      el.setAttribute("width", "100");
      el.setAttribute("height", "100");
      el.setAttribute("rx", String(Math.min(50, Math.max(0, radius * 100))));
    } else {
      el = document.createElementNS(SVG_NS, "path");
      el.setAttribute("d", STAR_PATH);
    }
    svg.appendChild(el);
    return svg;
  }

  #render() {
    clearTimeout(this.#timer);

    const rows = (this.getAttribute("grid") || DEFAULT_GRID)
      .split("/")
      .map((r) => r.trim())
      .filter(Boolean)
      .map((r) => [...r].map((c) => Number(c) || 0));
    const cols = Math.max(...rows.map((r) => r.length));
    const size = toLength(this.getAttribute("size"), "200px");
    const gap = parseFloat(this.getAttribute("gap-ratio") ?? "0.08");
    const radius = parseFloat(this.getAttribute("cell-radius") ?? "0.5");
    const shape = this.getAttribute("shape") || "star";
    const showOff = this.#flag("show-off");
    const animate = this.#flag("animate");
    const on = this.getAttribute("color") || "#f4f4f2";
    const acc = this.getAttribute("accent") || "#e4111b";

    const panel = document.createElement("div");
    panel.className = "panel";
    if (this.#flag("glow")) panel.classList.add("glow");
    if (animate) panel.classList.add("animate");

    // bg="none": çerçevesiz, yalnızca noktalar
    const bare = (this.getAttribute("bg") || "") === "none";
    if (bare) panel.classList.add("bare");

    // Hücre boyutu: panel genişliğinden dolgu ve boşluklar düşülerek bulunur
    const pad = bare ? 0 : 0.22;
    const unit = `calc(${size} / (${cols} + 2 * ${pad}))`;
    panel.style.width = size;
    panel.style.gridTemplateColumns = `repeat(${cols}, 1fr)`;
    panel.style.gap = `calc(${unit} * ${gap})`;
    panel.style.padding = `calc(${unit} * ${pad})`;
    panel.style.fontSize = unit;
    panel.style.setProperty("--bg", this.getAttribute("bg") || "#151515");
    panel.style.setProperty("--off", this.getAttribute("off-color") || "#262626");
    panel.style.setProperty("--on", on);
    panel.style.setProperty("--acc", acc);
    panel.style.setProperty("--on-glow", rgba(on, 0.55));
    panel.style.setProperty("--acc-glow", rgba(acc, 0.75));

    let order = 0;
    rows.forEach((row) => {
      for (let c = 0; c < cols; c++) {
        const kind = row[c] || 0;
        if (!kind && !showOff) {
          panel.appendChild(document.createElement("span"));
          continue;
        }
        const cell = this.#cell(kind, shape, radius);
        if (kind) {
          cell.style.setProperty("--boot", `${order * 90}ms`);
          cell.style.setProperty("--dur", `${(2.4 + Math.random() * 2.6).toFixed(2)}s`);
          cell.style.setProperty("--delay", `${(-Math.random() * 5).toFixed(2)}s`);
          order++;
        }
        panel.appendChild(cell);
      }
    });

    this.#root.replaceChildren();
    const style = document.createElement("style");
    style.textContent = STYLE;
    this.#root.append(style, panel);

    if (animate) {
      this.#timer = setTimeout(() => panel.classList.add("live"), order * 90 + 500);
    }
  }
}

if (!customElements.get("pixel-mark")) customElements.define("pixel-mark", PixelMark);
