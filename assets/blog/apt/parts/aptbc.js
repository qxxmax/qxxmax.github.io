// Fig. aptbc: PTBC with a defect-window flow (NF-APT-BC) and with band-local switching (APT-BC) at L=32, ratios to PTBC.
// Data: window.APT_aptbc from parts/build_aptbc.py (HIM job 98294). URL: ?aptbc_est=tau selects the second estimator.
(function () {
  "use strict";
  const B = window.BLOG, D = window.APT_aptbc;
  if (!B || !D) return;
  const svg = B.$("aptbc-svg"), out = B.$("aptbc-out");
  const S = Object.fromEntries(D.sets.map((s) => [s.id, s]));
  const ref = S.PTBC_L32;
  const ROWS = [
    { id: "PTBC_L32", zh: "PTBC", en: "PTBC", col: "#d9644a" },
    { id: "APTBC1_L32", zh: "APT-BC K=1", en: "APT-BC K=1", col: "#8a94a0" },
    { id: "APTBC5_L32", zh: "APT-BC K=5", en: "APT-BC K=5", col: "#4a5361" },
    { id: "NFBC8_L32", zh: "NF-APT-BC (8)", en: "NF-APT-BC (8)", col: "#1b8a7a", main: true },
    { id: "NFBC5_L32", zh: "NF-APT-BC (5)", en: "NF-APT-BC (5)", col: "#7cc4b8" },
  ];
  const COLS = [
    { zh: "路径长度 Λ", en: "path length Λ", v: (s) => [s.Lambda / ref.Lambda] },
    { zh: "往返时间", en: "round-trip time", v: (s) => [s.sweeps_per_roundtrip / ref.sweeps_per_roundtrip] },
    { zh: "规范力 / 样本", en: "forces per sample", u: "forces" },
    { zh: "CPU 秒 / 样本", en: "CPU s per sample", u: "cpu" },
  ];
  let est = /aptbc_est=tau/.test(location.search) ? "tau" : "var";
  if (est === "tau") document.querySelectorAll("#aptbc-est button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.v === "tau"));

  function val(c, s) {  // [point, lo68, hi68, lo95, hi95]
    if (c.v) return c.v(s);
    if (s.id === ref.id) return [1];
    if (est === "var") return [s[c.u + "_ratio"], ...s[c.u + "_ratio_ci"]];
    const m = s[c.u + "_ratio_tau"], e = s[c.u + "_ratio_tau_err"];
    return [m, Math.max(m - e, 0.011), m + e];
  }
  const f2 = (x) => (x >= 10 ? x.toFixed(0) : x >= 1 ? x.toFixed(1) : x.toFixed(2));

  function draw() {
    svg.innerHTML = "";
    const X0 = 112, X1 = 592, Y0 = 52, Y1 = 260, gap = 14, w = (X1 - X0 - 3 * gap) / 4;
    const lmin = Math.log10(0.01), lmax = Math.log10(20);
    const rowY = (i) => Y0 + 14 + i * ((Y1 - Y0 - 28) / (ROWS.length - 1));
    ROWS.forEach((r, i) => {
      if (r.main) B.el(svg, "rect", { x: 2, y: rowY(i) - 13, width: X1 - 2, height: 26, fill: "#e8f4f1", rx: 4 });
      B.el(svg, "text", { x: X0 - 10, y: rowY(i) + 4, "text-anchor": "end", "font-size": 11.5, fill: r.main ? "#1b8a7a" : B.INK, "font-weight": r.main ? 650 : 400 }, B.tr(r.zh, r.en));
    });
    COLS.forEach((c, j) => {
      const x0 = X0 + j * (w + gap), x1 = x0 + w;
      const xs = (v) => x0 + ((Math.log10(Math.max(v, 0.01)) - lmin) / (lmax - lmin)) * w;
      B.el(svg, "text", { x: (x0 + x1) / 2, y: Y0 - 12, "text-anchor": "middle", "font-size": 11.5, fill: B.INK, "font-weight": 600 }, B.tr(c.zh, c.en));
      if (j % 2 === 0) B.el(svg, "text", { x: x1 + gap / 2, y: Y0 - 36, "text-anchor": "middle", "font-size": 10.5, fill: B.GRAY },
        j < 2 ? B.tr("副本梯子", "replica ladder") : B.tr("每个独立样本的代价", "cost per independent sample"));
      B.el(svg, "rect", { x: x0, y: Y0, width: w, height: Y1 - Y0, fill: "none", stroke: "#e3e6ea" });
      [0.1, 1, 10].forEach((t) => {
        B.el(svg, "line", { x1: xs(t), x2: xs(t), y1: Y0, y2: Y1, stroke: t === 1 ? "#d9644a" : "#eceef1", "stroke-width": t === 1 ? 1.2 : 1, "stroke-dasharray": t === 1 ? "4 3" : "" });
        B.el(svg, "text", { x: xs(t), y: Y1 + 14, "text-anchor": "middle", "font-size": 10, fill: B.GRAY }, String(t));
      });
      ROWS.forEach((r, i) => {
        const s = S[r.id], v = val(c, s), y = rowY(i);
        if (v.length >= 5) B.el(svg, "line", { x1: xs(v[3]), x2: xs(v[4]), y1: y, y2: y, stroke: r.col, "stroke-width": 1.2 });
        if (v.length >= 3) B.el(svg, "line", { x1: xs(v[1]), x2: xs(v[2]), y1: y, y2: y, stroke: r.col, "stroke-width": 3.2, "stroke-linecap": "round" });
        const m = B.el(svg, "circle", { cx: xs(v[0]), cy: y, r: r.main ? 5.5 : 4.5, fill: r.col, stroke: "#fff", "stroke-width": 1.2 });
        B.el(m, "title", {}).textContent = `${B.tr(r.zh, r.en)}: ${f2(v[0])}` + (v.length >= 3 ? ` [${f2(v[1])}, ${f2(v[2])}]` : "");
      });
    });
    B.el(svg, "text", { x: (X0 + X1) / 2, y: Y1 + 32, "text-anchor": "middle", "font-size": 11.5, fill: B.INK },
      B.tr("相对 PTBC 的比值（越小越好）", "ratio to PTBC (smaller is better)"));
    const n = S.NFBC8_L32, cf = val(COLS[2], n), cs = val(COLS[3], n);
    out.innerHTML = B.tr(
      `NF-APT-BC（8 个副本）：Λ ×${f2(n.Lambda / ref.Lambda)}，往返时间 ×${f2(n.sweeps_per_roundtrip / ref.sweeps_per_roundtrip)}，规范力 ×${f2(cf[0])}（68%：${f2(cf[1])}–${f2(cf[2])}），CPU 秒 ×${f2(cs[0])}（${f2(cs[1])}–${f2(cs[2])}）`,
      `NF-APT-BC (8 replicas): Λ ×${f2(n.Lambda / ref.Lambda)}, round trip ×${f2(n.sweeps_per_roundtrip / ref.sweeps_per_roundtrip)}, forces ×${f2(cf[0])} (68%: ${f2(cf[1])}–${f2(cf[2])}), CPU s ×${f2(cs[0])} (${f2(cs[1])}–${f2(cs[2])})`
    );
  }
  B.group("aptbc-est", (v) => { est = v; draw(); });
  B.onLang(draw);
  draw();
})();
