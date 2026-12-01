// ASTRA blog: language switch, KaTeX and interactive figures driven by data.js (window.ASTRA_DATA, built by build_data.py).
// Fig. 2 per-run P_R in the double well; Fig. 3 models keeping both wells under five weightings;
// Fig. 5 chi_top/exact along the lines of constant physics; Fig. 6 continuum extrapolation (fits recomputed here);
// Fig. 7 finite-particle bias; Fig. 10 cost relative to the best tempering schedule.
(function () {
  "use strict";
  const D = window.ASTRA_DATA || {};
  const $ = (id) => document.getElementById(id);
  const C = { blue: "#7cc2b6", orange: "#e0a03a", green: "#009E73", grey: "#9aa1ad", ink: "#3b3f4a", red: "#1b8a7a" }; // blue = N 1024 (light teal), red = N 4096 (ASTRA teal)

  // ---------- language ----------
  const isZh = () => !document.body.classList.contains("lang-en");
  function setOptionLabels() {
    const zh = isZh();
    document.querySelectorAll("option[data-zh]").forEach((o) => (o.textContent = zh ? o.dataset.zh : o.dataset.en));
  }
  function setLang(l) {
    if (!["zh", "en", "both"].includes(l)) return;
    document.body.className = "lang-" + l;
    document.documentElement.lang = l === "en" ? "en" : "zh-CN";
    document.querySelectorAll(".switch button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.lang === l));
    try {
      localStorage.setItem("astra-blog-lang", l);
    } catch (e) {}
    setOptionLabels();
  }
  // bilingual labels for <select> options (options cannot hold the .zh/.en spans)
  const OPT = {
    both: ["both wells", "两个阱"],
    right: ["right well only", "只有右阱"],
    rightonly: ["right well only", "只有右阱"],
    prod: ["production only", "只算生产"],
    total: ["production + training", "生产 + 训练"],
  };
  document.querySelectorAll("select option").forEach((o) => {
    const t = OPT[o.value];
    if (t) {
      o.dataset.en = t[0];
      o.dataset.zh = t[1];
    }
  });
  try {
    const l = localStorage.getItem("astra-blog-lang");
    if (l) setLang(l);
  } catch (e) {}
  const ql = location.search.match(/lang=(zh|en|both)/);
  if (ql) setLang(ql[1]);

  // ---------- helpers ----------
  function fmtSE(m, se) {
    const d = se >= 0.1 ? 2 : se >= 0.01 ? 3 : se >= 0.001 ? 4 : 5;
    return m.toFixed(d) + "(" + Math.round(se * Math.pow(10, d)) + ")";
  }
  const tip = document.createElement("div");
  tip.id = "tip";
  document.body.appendChild(tip);
  function showTip(e, html) {
    tip.innerHTML = html;
    tip.style.left = e.clientX + 12 + "px";
    tip.style.top = e.clientY + 12 + "px";
    tip.style.opacity = 1;
  }
  function hideTip() {
    tip.style.opacity = 0;
  }
  function hover(mk, html) {
    mk.style.cursor = "pointer";
    mk.addEventListener("mousemove", (e) => showTip(e, html));
    mk.addEventListener("mouseleave", hideTip);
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
  const NS = "http://www.w3.org/2000/svg";
  function el(svg, tag, attrs, text) {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (text !== undefined) richText(e, text);
    svg.appendChild(e);
    return e;
  }
  const sc = (lo, hi, a, b) => (v) => a + ((v - lo) / (hi - lo)) * (b - a);
  const scLog = (lo, hi, a, b) => (v) => a + ((Math.log10(v) - Math.log10(lo)) / (Math.log10(hi) - Math.log10(lo))) * (b - a);
  function frame(svg, X0, X1, Y0, Y1, xl, yl) {
    el(svg, "line", { x1: X0, x2: X1, y1: Y1, y2: Y1, class: "ax" });
    el(svg, "line", { x1: X0, x2: X0, y1: Y0, y2: Y1, class: "ax" });
    if (xl) el(svg, "text", { x: (X0 + X1) / 2, y: Y1 + 36, "text-anchor": "middle" }, xl);
    const ym = (Y0 + Y1) / 2,
      xx = X0 - 48;
    el(svg, "text", { x: xx, y: ym, "text-anchor": "middle", transform: `rotate(-90 ${xx} ${ym})` }, yl);
  }
  function yTicks(svg, X0, X1, ys, vals, dec) {
    vals.forEach((v) => {
      el(svg, "line", { x1: X0, x2: X1, y1: ys(v), y2: ys(v), class: "grid" });
      el(svg, "text", { x: X0 - 6, y: ys(v) + 4, "text-anchor": "end", class: "tick" }, v.toFixed(dec));
    });
  }
  function xTicks(svg, Y0, Y1, xs, vals, lab) {
    vals.forEach((v) => {
      el(svg, "line", { x1: xs(v), x2: xs(v), y1: Y0, y2: Y1, class: "grid" });
      el(svg, "text", { x: xs(v), y: Y1 + 16, "text-anchor": "middle", class: "tick" }, lab ? lab(v) : String(v));
    });
  }
  function poly(svg, pts, col, dash, w) {
    if (pts.length < 2) return;
    el(svg, "path", {
      d: pts.map((p, i) => (i ? "L" : "M") + p[0].toFixed(1) + "," + p[1].toFixed(1)).join(""),
      fill: "none",
      stroke: col,
      "stroke-width": w || 1.8,
      "stroke-dasharray": dash || "",
    });
  }
  function marker(svg, shape, x, y, col, r) {
    r = r || 4.5;
    const a = { fill: col, stroke: "#fff", "stroke-width": 1.2 };
    if (shape === "sq") return el(svg, "rect", Object.assign({ x: x - r, y: y - r, width: 2 * r, height: 2 * r, rx: 1 }, a));
    if (shape === "dia")
      return el(svg, "path", Object.assign({ d: `M${x},${y - r}L${x + r},${y}L${x},${y + r}L${x - r},${y}Z` }, a, { fill: "#fff", stroke: col, "stroke-width": 1.6 }));
    if (shape === "star") {
      let d = "";
      for (let i = 0; i < 10; i++) {
        const rr = i % 2 ? r * 0.45 : r,
          t = -Math.PI / 2 + (i * Math.PI) / 5;
        d += (i ? "L" : "M") + (x + rr * Math.cos(t)).toFixed(1) + "," + (y + rr * Math.sin(t)).toFixed(1);
      }
      return el(svg, "path", { d: d + "Z", fill: col, stroke: "#fff", "stroke-width": 0.8 });
    }
    return el(svg, "circle", Object.assign({ cx: x, cy: y, r }, a));
  }
  function errbar(svg, x, y1, y2, col) {
    el(svg, "line", { x1: x, x2: x, y1, y2, stroke: col, "stroke-width": 1.4 });
    el(svg, "line", { x1: x - 3, x2: x + 3, y1, y2: y1, stroke: col, "stroke-width": 1.4 });
    el(svg, "line", { x1: x - 3, x2: x + 3, y1: y2, y2, stroke: col, "stroke-width": 1.4 });
  }
  function legend(svg, x, y, items) {
    items.forEach(([t, col, sh], i) => {
      if (sh === "line") el(svg, "line", { x1: x - 6, x2: x + 8, y1: y + i * 17, y2: y + i * 17, stroke: col, "stroke-width": 2, "stroke-dasharray": "4 3" });
      else marker(svg, sh || "c", x, y + i * 17, col, 4);
      el(svg, "text", { x: x + 13, y: y + 4 + i * 17 }, t);
    });
  }
  function dashedRef(svg, X0, X1, y) {
    el(svg, "line", { x1: X0, x2: X1, y1: y, y2: y, stroke: "#4a5263", "stroke-width": 1.2, "stroke-dasharray": "5 4" });
  }

  // ======================================================================
  // Fig. 2: double well, per-run P_R (5 models x 16 runs per setting)
  // ======================================================================
  const P_EX = 0.8153;
  const DWSET = {
    rkl: { en: "Reverse KL", zh: "反向 KL", col: C.orange },
    astra: { en: "ASTRA", zh: "ASTRA", col: C.blue },
    exact: { en: "Exact samples", zh: "精确样本", col: C.green },
    rec_phys: { en: "Physics term density", zh: "物理项中间密度", col: C.orange },
    rec_learn: { en: "Learned density", zh: "学习到的中间密度", col: C.blue },
  };
  const lost = (p) => p > 0.99999 || p < 1e-5;
  function dwPlot() {
    const svg = $("dw-svg");
    if (!svg || !D.dw) return;
    const zh = isZh(),
      init = $("dw-init").value;
    svg.innerHTML = "";
    const keys = init === "both" ? ["rkl", "astra", "exact"] : ["rec_phys", "rec_learn"];
    const X0 = 70,
      X1 = 545,
      Y0 = 15,
      Y1 = 260;
    let mn = 1;
    keys.forEach((k) => (D.dw.find((r) => r.key === k) || { seeds: [] }).seeds.forEach((rs) => rs.forEach((p) => (mn = Math.min(mn, p)))));
    const lo = Math.min(0.6, Math.floor(mn * 10) / 10);
    const ys = sc(lo, 1.03, Y1, Y0),
      yv = [];
    for (let v = lo; v <= 1.0001; v += 0.1) yv.push(v);
    yTicks(svg, X0, X1, ys, yv, 1);
    frame(svg, X0, X1, Y0, Y1, "", "P̂_R");
    dashedRef(svg, X0, X1, ys(P_EX));
    const w = (X1 - X0) / keys.length;
    const out = [];
    keys.forEach((k, ci) => {
      const S = DWSET[k],
        rec = D.dw.find((r) => r.key === k);
      if (!rec) return;
      const xc = X0 + w * (ci + 0.5);
      el(svg, "text", { x: xc, y: Y1 + 18, "text-anchor": "middle" }, zh ? S.zh : S.en);
      let keep = 0,
        runsBoth = 0,
        nRuns = 0;
      rec.seeds.forEach((runs, si) => {
        const xs0 = xc + (si - 2) * Math.min(26, w / 6);
        runs.forEach((p, j) => {
          const x = xs0 + (j - 7.5) * 0.9;
          const isLost = lost(p);
          nRuns++;
          if (!isLost) runsBoth++;
          const m = el(svg, "circle", { cx: x, cy: ys(p), r: 2.6, fill: isLost ? C.grey : S.col, "fill-opacity": 0.75 });
          hover(
            m,
            (zh ? `${S.zh} · 模型 ${si + 1} · 运行 ${j + 1}<br>P̂_R = ${p.toFixed(4)}` : `${S.en} · model ${si + 1} · run ${j + 1}<br>P̂_R = ${p.toFixed(4)}`) +
              (isLost ? (zh ? "<br>丢失左阱" : "<br>left well lost") : "")
          );
        });
        const mean = runs.reduce((a, b) => a + b, 0) / runs.length;
        if (runs.every((p) => !lost(p))) keep++;
        hover(
          marker(svg, "dia", xs0, ys(mean), "#1d2330", 5),
          zh ? `${S.zh} · 模型 ${si + 1}<br>16 次平均 = ${mean.toFixed(4)}` : `${S.en} · model ${si + 1}<br>16-run mean = ${mean.toFixed(4)}`
        );
      });
      out.push(zh ? `${S.zh}：${keep}/5 个模型、${runsBoth}/${nRuns} 次运行含两个阱` : `${S.en}: ${keep}/5 models, ${runsBoth}/${nRuns} runs with both wells`);
    });
    $("dw-out").textContent = out.join(" · ");
  }

  // ======================================================================
  // Fig. 3: models (of 10) keeping both wells, five weightings x two production densities
  // ======================================================================
  const ETA = [
    ["a_zero", "η = 0", "η = 0"],
    ["d_ess", "ESS rule", "ESS 规则"],
    ["c_linear", "η: 0 → 1", "η 线性 0→1"],
    ["b_one", "η = 1 in loss", "损失中 η = 1"],
    ["e_prest", "resample + HMC", "重采样 + HMC"],
  ];
  function etaPlot() {
    const svg = $("eta-svg");
    if (!svg || !D.eta) return;
    const zh = isZh(),
      init = $("eta-init").value;
    svg.innerHTML = "";
    const X0 = 70,
      X1 = 545,
      Y0 = 45,
      Y1 = 260;
    const ys = sc(0, 10, Y1, Y0);
    yTicks(svg, X0, X1, ys, [0, 2, 4, 6, 8, 10], 0);
    frame(svg, X0, X1, Y0, Y1, "", zh ? "保留两个阱的模型数（共 10）" : "models keeping both wells (of 10)");
    const w = (X1 - X0) / ETA.length,
      bw = Math.min(26, w / 3.2);
    const learned = [];
    ETA.forEach(([key, en, zhl], i) => {
      const xc = X0 + w * (i + 0.5);
      el(svg, "text", { x: xc, y: Y1 + 18, "text-anchor": "middle", class: "tick" }, zh ? zhl : en);
      [
        ["learned", C.blue, -1],
        ["base", C.orange, 1],
      ].forEach(([dens, col, side]) => {
        const r = D.eta.find((e) => e.init === init && e.setting === key && e.density === dens);
        if (!r) return;
        const x = xc + side * (bw / 2 + 1) - bw / 2;
        const bar = el(svg, "rect", { x, y: ys(r.both), width: bw, height: Math.max(Y1 - ys(r.both), 0.5), fill: col, "fill-opacity": 0.85 });
        el(svg, "text", { x: x + bw / 2, y: ys(r.both) - 4, "text-anchor": "middle", class: "tick" }, String(r.both));
        const dn = dens === "learned" ? (zh ? "学习到的中间密度" : "learned density") : zh ? "物理项中间密度" : "physics term density";
        hover(
          bar,
          `${zh ? zhl : en} · ${dn}<br>${zh ? "保留两个阱" : "both wells kept"}: ${r.both}/10<br>${zh ? "P̂_R 平均" : "mean P̂_R"} = ${fmtSE(r.mean, r.se)}`
        );
        if (dens === "learned") learned.push(r.both);
      });
    });
    [
      [zh ? "学习到的中间密度" : "learned density", C.blue],
      [zh ? "物理项中间密度" : "physics term density", C.orange],
    ].forEach(([t, col], i) => {
      const lx = X0 + 10 + i * 190;
      el(svg, "rect", { x: lx, y: 8, width: 12, height: 10, fill: col, "fill-opacity": 0.85 });
      el(svg, "text", { x: lx + 17, y: 17 }, t);
    });
    $("eta-out").textContent = zh
      ? `学习到的中间密度：${learned.join("、")}（按上图从左到右）`
      : `learned density: ${learned.join(", ")} (left to right)`;
  }

  // ======================================================================
  // Fig. 5: chi_top / exact along the lines of constant physics
  // ======================================================================
  function lcpPlot() {
    const svg = $("lcp-svg");
    if (!svg || !D.series) return;
    const zh = isZh(),
      line = $("lcp-line").value,
      show = { 1024: $("lcp-n1").checked, 4096: $("lcp-n4").checked };
    svg.innerHTML = "";
    const S = D.series.filter((s) => s.line === line && show[s.N]);
    let lo = 0.95,
      hi = 1.05;
    S.forEach((s) =>
      s.pts.forEach((p) => {
        lo = Math.min(lo, p.ratio - p.ratio_se);
        hi = Math.max(hi, p.ratio + p.ratio_se);
      })
    );
    lo = Math.floor((lo - 0.01) * 20) / 20;
    hi = Math.ceil((hi + 0.01) * 20) / 20;
    const X0 = 75,
      X1 = 545,
      Y0 = 20,
      Y1 = 260;
    const xs = sc(6, 34, X0, X1),
      ys = sc(lo, hi, Y1, Y0);
    const yv = [];
    for (let v = lo; v <= hi + 1e-9; v += 0.05) yv.push(+v.toFixed(2));
    yTicks(svg, X0, X1, ys, yv, 2);
    xTicks(svg, Y0, Y1, xs, [8, 12, 16, 20, 24, 32]);
    frame(svg, X0, X1, Y0, Y1, zh ? "格点尺寸 L" : "lattice size L", "χ_{top} / χ_{top}^{exact}");
    dashedRef(svg, X0, X1, ys(1));
    const sty = { 1024: [C.blue, "c", -0.25], 4096: [C.red, "sq", 0.25] };
    let inside = 0,
      total = 0;
    S.forEach((s) => {
      const [col, sh, dx] = sty[s.N];
      const pts = s.pts.slice().sort((a, b) => a.L - b.L);
      poly(
        svg,
        pts.map((p) => [xs(p.L + dx), ys(p.ratio)]),
        col,
        "",
        1.4
      );
      pts.forEach((p) => {
        const x = xs(p.L + dx);
        errbar(svg, x, ys(p.ratio - p.ratio_se), ys(p.ratio + p.ratio_se), col);
        const z = (p.ratio - 1) / p.ratio_se;
        total++;
        if (Math.abs(z) < 2) inside++;
        hover(
          marker(svg, sh, x, ys(p.ratio), col, 4.5),
          `β/L² = ${line} · N = ${s.N}<br>L = ${p.L}, β = ${p.beta} · ${p.runs} ${zh ? "次运行" : "runs"}<br>χ/χ_exact = ${fmtSE(p.ratio, p.ratio_se)} · z = ${z.toFixed(1)}`
        );
      });
    });
    legend(
      svg,
      X1 - 110,
      Y0 + 12,
      [
        ["N = 1024", C.blue, "c"],
        ["N = 4096", C.red, "sq"],
      ].filter((it) => show[+it[0].slice(4)])
    );
    $("lcp-out").textContent = total
      ? zh
        ? `显示的 ${total} 个点中 ${inside} 个在 2 个标准误差内`
        : `${inside} of ${total} shown points within 2 standard errors`
      : "";
  }

  // ======================================================================
  // Fig. 6: continuum extrapolation beta*chi_top vs 1/beta, weighted linear fits recomputed here
  // ======================================================================
  function wfit(x, y, e) {
    let S = 0,
      Sx = 0,
      Sy = 0,
      Sxx = 0,
      Sxy = 0;
    for (let i = 0; i < x.length; i++) {
      const w = 1 / (e[i] * e[i]);
      S += w;
      Sx += w * x[i];
      Sy += w * y[i];
      Sxx += w * x[i] * x[i];
      Sxy += w * x[i] * y[i];
    }
    const det = S * Sxx - Sx * Sx;
    return { a: (Sxx * Sy - Sx * Sxy) / det, b: (S * Sxy - Sx * Sy) / det, a_se: Math.sqrt(Sxx / det) };
  }
  function contPlot() {
    const svg = $("cont-svg");
    if (!svg || !D.series || !D.exact) return;
    const zh = isZh(),
      line = $("cont-line").value,
      show = { 1024: $("cont-n1").checked, 4096: $("cont-n4").checked },
      showEx = $("cont-ex").checked;
    svg.innerHTML = "";
    const E = D.exact[line];
    const S = D.series.filter((s) => s.line === line && show[s.N] && s.pts.length >= 3 && s.pts[0].bchi !== undefined);
    const xmax = line === "3/32" ? 0.18 : 0.11;
    let lo = E.cont,
      hi = E.cont;
    const exPts = E.pts.filter((p) => p[2] <= xmax && p[0] >= 8);
    exPts.forEach((p) => {
      lo = Math.min(lo, p[3]);
      hi = Math.max(hi, p[3]);
    });
    S.forEach((s) =>
      s.pts.forEach((p) => {
        lo = Math.min(lo, p.bchi - p.bchi_se);
        hi = Math.max(hi, p.bchi + p.bchi_se);
      })
    );
    const pad = 0.08 * (hi - lo);
    lo -= pad;
    hi += pad;
    const X0 = 80,
      X1 = 545,
      Y0 = 20,
      Y1 = 260;
    const xs = sc(-0.004, xmax, X0, X1),
      ys = sc(lo, hi, Y1, Y0);
    const step = hi - lo > 0.006 ? 0.002 : 0.001,
      yv = [];
    for (let v = Math.ceil(lo / step) * step; v <= hi; v += step) yv.push(v);
    yTicks(svg, X0, X1, ys, yv, 3);
    const xv = line === "3/32" ? [0, 0.04, 0.08, 0.12, 0.16] : [0, 0.025, 0.05, 0.075, 0.1];
    xTicks(svg, Y0, Y1, xs, xv, (v) => (v === 0 ? "0" : v.toString()));
    frame(svg, X0, X1, Y0, Y1, "1/β  (∝ a²)", "β χ_{top}");
    if (showEx) {
      poly(
        svg,
        exPts.map((p) => [xs(p[2]), ys(p[3])]),
        "#7a8191",
        "2 3",
        1.4
      );
      hover(
        marker(svg, "star", xs(0), ys(E.cont), "#1d2330", 8),
        zh ? `精确连续值 β χ_top = ${E.cont.toFixed(5)}` : `exact continuum β χ_top = ${E.cont.toFixed(5)}`
      );
    }
    const sty = { 1024: [C.blue, "c"], 4096: [C.red, "sq"] };
    const out = [];
    S.forEach((s) => {
      const [col, sh] = sty[s.N];
      const x = s.pts.map((p) => 1 / p.beta),
        y = s.pts.map((p) => p.bchi),
        e = s.pts.map((p) => p.bchi_se);
      const f = wfit(x, y, e);
      poly(
        svg,
        [
          [xs(0), ys(f.a)],
          [xs(Math.max(...x)), ys(f.a + f.b * Math.max(...x))],
        ],
        col,
        "",
        1.3
      );
      s.pts.forEach((p) => {
        const xx = xs(1 / p.beta);
        errbar(svg, xx, ys(p.bchi - p.bchi_se), ys(p.bchi + p.bchi_se), col);
        hover(
          marker(svg, sh, xx, ys(p.bchi), col, 4.3),
          `N = ${s.N} · L = ${p.L}, β = ${p.beta}<br>β χ_top = ${fmtSE(p.bchi, p.bchi_se)}<br>${zh ? "精确（有限格距）" : "exact (finite a)"} = ${p.bchi_exact.toFixed(5)}`
        );
      });
      hover(
        marker(svg, sh, xs(0), ys(f.a), col, 3.5),
        `N = ${s.N} · ${zh ? "截距" : "intercept"} = ${fmtSE(f.a, f.a_se)}`
      );
      out.push(`N=${s.N}: ${zh ? "截距" : "intercept"} ${fmtSE(f.a, f.a_se)}`);
    });
    legend(
      svg,
      X0 + 20,
      Y0 + 12,
      [
        ["ASTRA, N = 1024", C.blue, "c", show[1024] && S.some((s) => s.N === 1024)],
        ["ASTRA, N = 4096", C.red, "sq", show[4096] && S.some((s) => s.N === 4096)],
      ]
        .filter((it) => it[3])
        .map((it) => it.slice(0, 3))
    );
    out.push((zh ? "精确连续值 " : "exact continuum ") + E.cont.toFixed(5));
    if (line === "5/32" && show[4096]) out.push(zh ? "（5/32 线上 N=4096 只有一个点，不做拟合）" : "(5/32 has a single N=4096 point; no fit)");
    $("cont-out").textContent = out.join(" · ");
  }

  // ======================================================================
  // Fig. 7: finite-particle bias at L=8, beta=9.6
  // ======================================================================
  function finPlot() {
    const svg = $("fin-svg");
    if (!svg || !D.finiteN) return;
    const zh = isZh();
    svg.innerHTML = "";
    const X0 = 80,
      X1 = 520,
      Y0 = 15,
      Y1 = 190;
    const xs = scLog(700, 12000, X0, X1),
      ys = sc(0.9, 1.03, Y1, Y0);
    yTicks(svg, X0, X1, ys, [0.9, 0.92, 0.94, 0.96, 0.98, 1.0, 1.02], 2);
    xTicks(svg, Y0, Y1, xs, [1024, 2048, 4096, 8192]);
    frame(svg, X0, X1, Y0, Y1, zh ? "粒子数 N" : "particle number N", "χ / χ_exact");
    dashedRef(svg, X0, X1, ys(1));
    D.finiteN.forEach((p) => {
      const x = xs(p.N);
      errbar(svg, x, ys(p.ratio - p.ratio_se), ys(p.ratio + p.ratio_se), C.blue);
      hover(
        marker(svg, "c", x, ys(p.ratio), C.blue, 5),
        `N = ${p.N} · ${p.runs} ${zh ? "次运行" : "runs"}<br>χ/χ_exact = ${fmtSE(p.ratio, p.ratio_se)} · z = ${((p.ratio - 1) / p.ratio_se).toFixed(1)}`
      );
    });
  }

  // ======================================================================
  // Fig. 10: time per effective sample, ASTRA / best tempering
  // ======================================================================
  function costPlot() {
    const svg = $("cost-svg");
    if (!svg || !D.cost) return;
    const zh = isZh(),
      mode = $("cost-mode").value;
    svg.innerHTML = "";
    const rows = D.cost.slice();
    const order = { "3/32": 0, "0.156": 1, other: 2 };
    rows.sort((a, b) => order[a.line] - order[b.line] || a.L - b.L);
    const X0 = 70,
      X1 = 545,
      Y0 = 20,
      Y1 = 250;
    const ys = scLog(1, 100, Y1, Y0);
    [1, 2, 5, 10, 20, 50, 100].forEach((v) => {
      el(svg, "line", { x1: X0, x2: X1, y1: ys(v), y2: ys(v), class: "grid" });
      el(svg, "text", { x: X0 - 6, y: ys(v) + 4, "text-anchor": "end", class: "tick" }, String(v));
    });
    frame(svg, X0, X1, Y0, Y1, "", zh ? "耗时之比 ASTRA / 回火" : "time ratio ASTRA / tempering");
    const w = (X1 - X0) / rows.length;
    let prev = null;
    rows.forEach((r, i) => {
      const v = r[mode],
        xc = X0 + w * (i + 0.5);
      const bar = el(svg, "rect", { x: xc - w * 0.32, y: ys(v), width: w * 0.64, height: Y1 - ys(v), fill: C.orange, "fill-opacity": 0.8 });
      el(svg, "text", { x: xc, y: ys(v) - 4, "text-anchor": "middle", class: "tick" }, v < 10 ? v.toFixed(1) : v.toFixed(0));
      el(svg, "text", { x: xc, y: Y1 + 14, "text-anchor": "middle", class: "tick" }, String(r.L));
      el(svg, "text", { x: xc, y: Y1 + 27, "text-anchor": "middle", class: "tick" }, String(r.beta));
      const ln = r.line === "0.156" ? "5/32" : r.line === "other" ? (zh ? "其他" : "other") : r.line;
      hover(
        bar,
        `L = ${r.L}, β = ${r.beta} (${ln})<br>${zh ? "最好的回火" : "best tempering"}: ${r.temp.replace("tempering ", "")}<br>${zh ? "只算生产" : "production"}: ${r.prod.toFixed(1)}× · ${zh ? "含训练" : "with training"}: ${r.total.toFixed(1)}×`
      );
      if (prev !== null && prev !== r.line) el(svg, "line", { x1: xc - w / 2, x2: xc - w / 2, y1: Y0, y2: Y1 + 40, stroke: "#c9ced8", "stroke-dasharray": "3 3" });
      prev = r.line;
    });
    el(svg, "text", { x: X0 - 8, y: Y1 + 14, "text-anchor": "end", class: "tick" }, "L");
    el(svg, "text", { x: X0 - 8, y: Y1 + 27, "text-anchor": "end", class: "tick" }, "β");
    // group labels
    ["3/32", "0.156", "other"].forEach((g) => {
      const idx = rows.map((r, i) => (r.line === g ? i : -1)).filter((i) => i >= 0);
      if (!idx.length) return;
      const xc = X0 + w * ((idx[0] + idx[idx.length - 1]) / 2 + 0.5);
      const lab = g === "0.156" ? "β/L² = 5/32" : g === "other" ? (zh ? "L=32, β=12" : "L=32, β=12") : "β/L² = 3/32";
      el(svg, "text", { x: xc, y: Y1 + 44, "text-anchor": "middle" }, lab);
    });
    const vals = rows.map((r) => r[mode]);
    $("cost-out").textContent = zh
      ? `回火在全部 ${rows.length} 个点上更便宜：${Math.min(...vals).toFixed(1)}–${Math.max(...vals).toFixed(0)} 倍`
      : `tempering is cheaper at all ${rows.length} points: ${Math.min(...vals).toFixed(1)}–${Math.max(...vals).toFixed(0)}×`;
  }

  function redrawAll() {
    hideTip();
    dwPlot();
    etaPlot();
    lcpPlot();
    contPlot();
    finPlot();
    costPlot();
  }

  document.addEventListener("DOMContentLoaded", () => {
    if (window.renderMathInElement)
      renderMathInElement(document.body, {
        delimiters: [
          { left: "$$", right: "$$", display: true },
          { left: "$", right: "$", display: false },
        ],
        throwOnError: false,
      });
    setOptionLabels();
    [
      ["dw-init", "change", dwPlot],
      ["eta-init", "change", etaPlot],
      ["lcp-line", "change", lcpPlot],
      ["lcp-n1", "change", lcpPlot],
      ["lcp-n4", "change", lcpPlot],
      ["cont-line", "change", contPlot],
      ["cont-n1", "change", contPlot],
      ["cont-n4", "change", contPlot],
      ["cont-ex", "change", contPlot],
      ["cost-mode", "change", costPlot],
    ].forEach(([id, ev, fn]) => {
      if ($(id)) $(id).addEventListener(ev, fn);
    });
    document.querySelectorAll(".switch button").forEach((b) =>
      b.addEventListener("click", () => {
        setLang(b.dataset.lang);
        redrawAll();
      })
    );
    redrawAll();
  });
})();
