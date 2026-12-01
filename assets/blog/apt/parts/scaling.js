// Fig. scaling: forces per independent sample vs L (log-log, CPU runs) with L^z fits, and the fitted exponents z.
(function () {
  "use strict";
  const S = window.APT_SCALING, B = window.BLOG;
  if (!S || !B || !document.getElementById("scaling-svg")) return;
  const { $, el, tr, onLang, INK, GRAY } = B;
  const svg = $("scaling-svg");
  const COL = { NF: "#1b8a7a", PT3: "#d9644a", PT: "#e0a03a", PTloc4: "#8e3b12", K1: "#8a94a0", K3: "#6b7480", K5: "#4a5361" };
  const NAME = {
    NF: ["NF-APT", "NF-APT"], PT3: ["PT 3 步", "PT, 3 steps"], PT: ["PT 5 步", "PT, 5 steps"], PTloc4: ["PT-4H", "PT-4H"],
    K1: ["APT K=1", "APT K=1"], K3: ["APT K=3", "APT K=3"], K5: ["APT K=5", "APT K=5"],
  };
  const ORDER = ["NF", "PT3", "PT", "PTloc4", "K1", "K3", "K5"];
  const nm = (m) => tr(NAME[m][0], NAME[m][1]);
  const X0 = 74, X1 = 360, Y0 = 20, Y1 = 290;
  const lx = Math.log, xl = lx(30), xh = lx(68);
  const xs = (L) => X0 + ((lx(L) - xl) / (xh - xl)) * (X1 - X0);
  const ys = (v) => Y1 - ((Math.log10(v) - 3) / 3) * (Y1 - Y0);
  const ZX0 = 448, ZX1 = 588, zx = (z) => ZX0 + ((z - 4) / 5) * (ZX1 - ZX0);
  const zy = (i) => Y0 + 22 + i * 36;
  let sel = "NF";
  const sci = (v) => { const e = Math.floor(Math.log10(v)); return `${(v / 10 ** e).toFixed(1)}×10<sup>${e}</sup>`; };

  function draw() {
    svg.innerHTML = "";
    // left: cost vs L
    for (let e = 3; e <= 6; e++) {
      el(svg, "line", { x1: X0, x2: X1, y1: ys(10 ** e), y2: ys(10 ** e), stroke: "#eceef1" });
      el(svg, "text", { x: X0 - 6, y: ys(10 ** e) + 4, "text-anchor": "end", "font-size": 10.5, fill: GRAY }, `10^{${e}}`);
    }
    [32, 40, 46, 52, 58, 64].forEach((L) => el(svg, "text", { x: xs(L), y: Y1 + 15, "text-anchor": "middle", "font-size": 10.5, fill: GRAY }, String(L)));
    el(svg, "line", { x1: X0, x2: X1, y1: Y1, y2: Y1, stroke: INK, "stroke-width": 0.8 });
    el(svg, "line", { x1: X0, x2: X0, y1: Y0, y2: Y1, stroke: INK, "stroke-width": 0.8 });
    el(svg, "text", { x: (X0 + X1) / 2, y: Y1 + 34, "text-anchor": "middle", "font-size": 11.5, fill: INK }, tr("格子边长 L（对数）", "lattice size L (log)"));
    const ym = (Y0 + Y1) / 2;
    el(svg, "text", { x: X0 - 48, y: ym, "text-anchor": "middle", "font-size": 11.5, fill: INK, transform: `rotate(-90 ${X0 - 48} ${ym})` }, tr("规范力次数 / 独立样本", "gauge forces per sample"));
    const defs = el(svg, "defs", {}), cp = el(defs, "clipPath", { id: "scaling-clip" });
    el(cp, "rect", { x: X0, y: Y0, width: X1 - X0, height: Y1 - Y0 });
    const order = ORDER.filter((m) => m !== sel).concat([sel]);
    order.forEach((m) => {
      const M = S.methods[m], on = m === sel, col = COL[m];
      const g = el(svg, "g", { opacity: on ? 1 : 0.35, style: "cursor:pointer" });
      const fit = (L) => Math.exp(M.b + M.z * Math.log(L));
      el(g, "line", { x1: xs(30), y1: ys(fit(30)), x2: xs(68), y2: ys(fit(68)), stroke: col, "stroke-width": on ? 2.2 : 1.2, "clip-path": "url(#scaling-clip)" });
      M.L.forEach((L, i) => el(g, "circle", { cx: xs(L), cy: ys(M.cost[i]), r: on ? 4.2 : 3, fill: col }));
      g.addEventListener("mouseenter", () => pick(m));
      g.addEventListener("click", () => pick(m));
    });
    // right: exponents
    el(svg, "text", { x: (ZX0 + ZX1) / 2, y: Y0 - 2, "text-anchor": "middle", "font-size": 11.5, "font-weight": 600, fill: INK }, tr("指数 z（95% 区间）", "exponent z (95% interval)"));
    const nf = S.methods.NF;
    el(svg, "rect", { x: zx(nf.ci95[0]), width: zx(nf.ci95[1]) - zx(nf.ci95[0]), y: Y0 + 6, height: zy(ORDER.length - 1) - Y0 + 8, fill: "#e6f3f0" });
    [4, 5, 6, 7, 8, 9].forEach((z) => {
      el(svg, "line", { x1: zx(z), x2: zx(z), y1: Y1, y2: Y1 + 4, stroke: INK, "stroke-width": 0.8 });
      el(svg, "text", { x: zx(z), y: Y1 + 15, "text-anchor": "middle", "font-size": 10.5, fill: GRAY }, String(z));
    });
    el(svg, "line", { x1: ZX0, x2: ZX1, y1: Y1, y2: Y1, stroke: INK, "stroke-width": 0.8 });
    el(svg, "text", { x: (ZX0 + ZX1) / 2, y: Y1 + 34, "text-anchor": "middle", "font-size": 11.5, fill: INK }, tr("代价 ∝ L^{z}", "cost ∝ L^{z}"));
    ORDER.forEach((m, i) => {
      const M = S.methods[m], on = m === sel, col = COL[m], y = zy(i);
      const g = el(svg, "g", { opacity: on ? 1 : 0.55, style: "cursor:pointer" });
      el(g, "rect", { x: ZX0 - 70, y: y - 14, width: ZX1 - ZX0 + 74, height: 28, fill: "transparent" });
      el(g, "text", { x: ZX0 - 8, y: y + 4, "text-anchor": "end", "font-size": 11, "font-weight": on ? 700 : 400, fill: col }, nm(m));
      el(g, "line", { x1: zx(M.ci95[0]), x2: zx(M.ci95[1]), y1: y, y2: y, stroke: col, "stroke-width": on ? 2.2 : 1.4 });
      el(g, "circle", { cx: zx(M.z), cy: y, r: on ? 4.5 : 3.5, fill: col });
      g.addEventListener("mouseenter", () => pick(m));
      g.addEventListener("click", () => pick(m));
    });
    const M = S.methods[sel], L = M.L[M.L.length - 1];
    $("scaling-out").innerHTML = tr(
      `<b style="color:${COL[sel]}">${nm(sel)}</b>　z = ${M.z.toFixed(1)}（95% 区间 ${M.ci95[0].toFixed(1)} 到 ${M.ci95[1].toFixed(1)}），L = ${L} 上每个独立样本 ${sci(M.cost[M.cost.length - 1])} 次力`,
      `<b style="color:${COL[sel]}">${nm(sel)}</b>　z = ${M.z.toFixed(1)} (95% interval ${M.ci95[0].toFixed(1)} to ${M.ci95[1].toFixed(1)}), ${sci(M.cost[M.cost.length - 1])} forces per independent sample at L = ${L}`
    );
  }
  function pick(m) { if (m !== sel) { sel = m; draw(); } }
  const q = location.search.match(/scaling=(\w+)/);
  if (q && S.methods[q[1]]) sel = q[1];
  draw();
  onLang(draw);
})();
