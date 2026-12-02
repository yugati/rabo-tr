// rabo.tr — LED panel üzerinde yanıp sönen Rabo logosu

// 5x5 ızgara. 1 = beyaz yıldız, 2 = kırmızı yıldız, 0 = sönük LED
const PATTERN = [
  [1, 1, 1, 1, 0],
  [1, 0, 0, 0, 1],
  [1, 1, 1, 1, 0],
  [1, 0, 0, 2, 0],
  [1, 0, 0, 0, 2],
];

// Dört köşeli, içbükey kenarlı yıldız: dört teğet dairenin arasında kalan boşluk
const STAR_PATH =
  "M0 -50 A50 50 0 0 0 50 0 A50 50 0 0 0 0 50 A50 50 0 0 0 -50 0 A50 50 0 0 0 0 -50 Z";

const SVG_NS = "http://www.w3.org/2000/svg";

function star(kind) {
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("viewBox", "-50 -50 100 100");
  svg.classList.add("led", kind === 2 ? "red" : kind === 1 ? "white" : "off");
  const path = document.createElementNS(SVG_NS, "path");
  path.setAttribute("d", STAR_PATH);
  svg.appendChild(path);
  return svg;
}

function build(panel) {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let order = 0;
  PATTERN.forEach((row) =>
    row.forEach((kind) => {
      const led = star(kind);
      if (kind) {
        // Açılış: yıldızlar sırayla yanar
        led.style.setProperty("--boot", `${order * 90}ms`);
        // Kırpışma: her yıldız kendi ritminde
        led.style.setProperty("--blink-dur", `${(2.4 + Math.random() * 2.6).toFixed(2)}s`);
        led.style.setProperty("--blink-delay", `${(-Math.random() * 5).toFixed(2)}s`);
        order++;
      }
      panel.appendChild(led);
    })
  );
  if (reduced) panel.classList.add("static");
  else {
    const bootMs = order * 90 + 500;
    setTimeout(() => panel.classList.add("live"), bootMs);
  }
}

build(document.getElementById("logo"));
