(() => {
  "use strict";
  const samples = JSON.parse(document.getElementById("samples").textContent);
  const root = document.documentElement;
  const left = 62,
    right = 379,
    top = 33,
    bottom = 173;
  const blue = "#0072b2",
    orange = "#df8c00",
    ink = "#202228";
  const scale = (lo, hi, a, b) => (v) => a + ((v - lo) * (b - a)) / (hi - lo);
  const label = (x, y, value, anchor = "middle", size = 13) => `<text x="${x}" y="${y}" text-anchor="${anchor}" font-size="${size}">${value}</text>`;
  const line = (x1, y1, x2, y2, color = ink, width = 1, dash = "") =>
    `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-width="${width}"${dash ? ' stroke-dasharray="' + dash + '"' : ""}/>`;
  const disc = (x, y, r = 3.4) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${blue}"/>`;
  const square = (x, y, hollow = false) => {
    const half = hollow ? 4.1 : 3.1;
    return `<rect x="${x - half}" y="${y - half}" width="${2 * half}" height="${2 * half}" stroke="${orange}" stroke-width="${hollow ? 1.9 : 0.7}" fill="${hollow ? "white" : orange}"/>`;
  };

  function axes(X, Y, xticks, yticks, xlabel, ylabel, precision) {
    const middle = (top + bottom) / 2;
    const items = [];
    for (const t of xticks) {
      items.push(line(X(t), top, X(t), bottom, "#dedede", 0.8), line(X(t), bottom, X(t), bottom + 4), label(X(t), bottom + 18, t));
    }
    for (const t of yticks) {
      items.push(
        line(left, Y(t), right, Y(t), "#dedede", 0.8),
        line(left - 4, Y(t), left, Y(t)),
        label(left - 7, Y(t) + 4.5, t.toFixed(precision), "end")
      );
    }
    items.push(
      `<rect x="${left}" y="${top}" width="${right - left}" height="${bottom - top}" fill="none" stroke="${ink}"/>`,
      label((left + right) / 2, 211, xlabel, "middle", 14),
      `<g transform="translate(16 ${middle}) rotate(-90)">${label(0, 0, ylabel, "middle", 14)}</g>`
    );
    return items.join("");
  }

  function paint(id, title, parts) {
    const svg = document.querySelector("#" + id + " svg.plot");
    if (!svg) return;
    svg.setAttribute("aria-label", title);
    svg.innerHTML = `<rect width="400" height="220" fill="white"/><g fill="${ink}" font-family="Arial, PingFang SC, sans-serif" font-weight="400" letter-spacing="0">${parts.join("")}</g>`;
  }

  function nhmc(zh) {
    const X = scale(0.1, 0.85, left, right),
      Y = scale(0.1, 0.85, bottom, top);
    const ticks = [0.2, 0.4, 0.6, 0.8];
    const parts = [
      disc(76, 16, 3.2),
      label(87, 20.5, zh ? "完整往返" : "Full trip", "start"),
      square(168, 16, true),
      label(180, 20.5, zh ? "截断 (s = 12)" : "Truncated (s = 12)", "start"),
      line(299, 16, 319, 16, "#595959", 1.5, "5 3"),
      label(325, 20.5, "y = x", "start"),
      axes(X, Y, ticks, ticks, zh ? "预测接受率" : "Predicted acceptance", zh ? "实测接受率" : "Measured acceptance", 1),
      line(left, bottom, right, top, "#595959", 1.5, "5 3"),
    ];
    // Nearly coincident observations around (0.56, 0.55) remain at their true coordinates.
    // Draw open squares first so the corresponding blue circle remains visible inside.
    for (const group of ["rtp12", "rt"]) {
      for (const [type, L, kappa, predicted, measured] of samples.models) {
        if (type !== group) continue;
        const x = X(predicted),
          y = Y(measured);
        parts.push(
          `<g><title>L = ${L}, κ = ${kappa} · (${predicted.toFixed(4)}, ${measured.toFixed(4)})</title>`,
          type === "rt" ? disc(x, y, 3.2) : square(x, y, true),
          "</g>"
        );
      }
    }
    paint(
      "nhmc",
      zh
        ? "七个模型的完整与截断往返更新，预测接受率对照实测接受率"
        : "Predicted and measured acceptance of full and truncated round trips for seven models",
      parts
    );
  }

  function draw() {
    const zh = root.dataset.lang === "zh";
    nhmc(zh);
  }
  draw();
  new MutationObserver(draw).observe(root, { attributes: true, attributeFilter: ["data-lang"] });
})();
