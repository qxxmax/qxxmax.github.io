// lib.js: shared helpers for the APT blog figures (copied from the ASTRA blog). Exposes window.BLOG.
(function () {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const NS = "http://www.w3.org/2000/svg";
  const isZh = () => !document.body.classList.contains("lang-en");
  const tr = (zh, en) => (isZh() ? zh : en);
  const TEAL = "#1b8a7a", CORAL = "#d9644a", INK = "#1f2a36", GRAY = "#8a94a0";
  function el(p, tag, a, txt) {
    const e = document.createElementNS(NS, tag);
    let st = "";
    for (const k in a) {
      if (tag === "text" && (k === "fill" || k === "font-size" || k === "font-weight")) st += `${k}:${a[k]}${k === "font-size" ? "px" : ""};`;
      else e.setAttribute(k, a[k]);
    }
    if (st) e.setAttribute("style", st);
    if (txt !== undefined) richText(e, txt);
    p.appendChild(e);
    return e;
  }

  // text with _{sub} and ^{sup} pieces rendered as tspans (dy shifts, so it works in every browser)
  function richText(e, s) {
    const parts = String(s).split(/([_^]\{[^}]*\})/);
    if (parts.length === 1) {
      e.textContent = s;
      return;
    }
    let shift = 0;
    parts.forEach((p) => {
      if (!p) return;
      const t = document.createElementNS("http://www.w3.org/2000/svg", "tspan");
      let want = 0;
      if (p[0] === "_" && p[1] === "{") (want = 0.32), (p = p.slice(2, -1));
      else if (p[0] === "^" && p[1] === "{") (want = -0.42), (p = p.slice(2, -1));
      if (want !== shift) t.setAttribute("dy", (want - shift).toFixed(2) + "em");
      if (want) t.setAttribute("style", "font-size:72%");
      shift = want;
      t.textContent = p;
      e.appendChild(t);
    });
  }
  const onLang = (f) => new MutationObserver(f).observe(document.body, { attributes: true, attributeFilter: ["class"] });

  function b64(s, Ctor) {
    const bin = atob(s), u = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    return new Ctor(u.buffer);
  }  // ---------------------------------------------------------------- small plotting helpers for the static-data demos
  function axes(svg, X0, X1, Y0, Y1, xt, yt, xs, ys, xl, yl) {
    yt.forEach(([v, lab]) => {
      el(svg, "line", { x1: X0, x2: X1, y1: ys(v), y2: ys(v), stroke: "#eceef1" });
      el(svg, "text", { x: X0 - 6, y: ys(v) + 4, "text-anchor": "end", "font-size": 10.5, fill: GRAY }, lab);
    });
    xt.forEach(([v, lab]) => el(svg, "text", { x: xs(v), y: Y1 + 15, "text-anchor": "middle", "font-size": 10.5, fill: GRAY }, lab));
    el(svg, "line", { x1: X0, x2: X1, y1: Y1, y2: Y1, stroke: INK, "stroke-width": 0.8 });
    el(svg, "line", { x1: X0, x2: X0, y1: Y0, y2: Y1, stroke: INK, "stroke-width": 0.8 });
    if (xl) el(svg, "text", { x: (X0 + X1) / 2, y: Y1 + 32, "text-anchor": "middle", "font-size": 11.5, fill: INK }, xl);
    if (yl) {
      const ym = (Y0 + Y1) / 2;
      el(svg, "text", { x: X0 - 44, y: ym, "text-anchor": "middle", "font-size": 11.5, fill: INK, transform: `rotate(-90 ${X0 - 44} ${ym})` }, yl);
    }
  }
  function ebar(svg, x, y, lo, hi, col, shape, tipHtml) {
    el(svg, "line", { x1: x, x2: x, y1: lo, y2: hi, stroke: col, "stroke-width": 1.4 });
    const m = shape === "sq"
      ? el(svg, "rect", { x: x - 5, y: y - 5, width: 10, height: 10, fill: "#fff", stroke: col, "stroke-width": 1.8 })
      : el(svg, "circle", { cx: x, cy: y, r: 5, fill: col, stroke: "#fff", "stroke-width": 1.2 });
    if (tipHtml) {
      const t = el(m, "title", {});
      t.textContent = tipHtml;
    }
    return m;
  }
  const fmt = (m, se) => {
    const d = se >= 0.01 ? 3 : se >= 0.001 ? 4 : 5;
    return m.toFixed(d) + "(" + Math.round(se * Math.pow(10, d)) + ")";
  };
  function group(id, cb) {
    const btns = document.querySelectorAll(`#${id} button`);
    btns.forEach((b) =>
      b.addEventListener("click", () => {
        btns.forEach((x) => x.setAttribute("aria-pressed", x === b));
        cb(b.dataset.v);
      })
    );
  }


  window.BLOG = { $, el, richText, tr, isZh, onLang, axes, ebar, fmt, group, b64, TEAL, CORAL, INK, GRAY };
})();
