// APT blog, ladder figure: replica ladders (rungs at their couplings, bars coloured by swap acceptance), real replica
// walks at equal gauge-force budget, and measured vs predicted round-trip times. Data: window.APT_LADDER (ladder_data.js).
(function () {
  "use strict";
  const D = window.APT_LADDER, B = window.BLOG;
  if (!D || !B || !document.getElementById("demo-ladder")) return;
  const { $, el, tr, onLang, INK, GRAY } = B;
  const COL = { NF: "#1b8a7a", NFdense: "#1b8a7a", PT3: "#d9644a", PT: "#e0a03a", PTloc4: "#8e3b12", K1: "#8a94a0", K3: "#6b7480", K5: "#4a5361" };
  const NAME = {
    NF: ["NF-APT", "NF-APT"], NFdense: ["NF-APT", "NF-APT"], PT3: ["PT 3 步", "PT 3 steps"], PT: ["PT 5 步", "PT 5 steps"],
    PTloc4: ["PT-4H", "PT-4H"], K1: ["APT K=1", "APT K=1"], K3: ["APT K=3", "APT K=3"], K5: ["APT K=5", "APT K=5"],
  };
  const nm = (m) => tr(NAME[m][0], NAME[m][1]);
  const ALTS = ["PT3", "PT", "PTloc4", "K1", "K3", "K5"];
  const st = { L: 64, alt: "PT3", nf: "NF", rt: "tau", F: 0, playing: false, done: false };
  const q = location.search;
  const qp = (k) => { const m = q.match(new RegExp(k + "=([\\w.]+)")); return m ? m[1] : null; };
  if (qp("ladder_L") && D.Ls.includes(+qp("ladder_L"))) st.L = +qp("ladder_L");
  if (qp("ladder_m") && ALTS.includes(qp("ladder_m"))) st.alt = qp("ladder_m");
  if (qp("ladder_nf") === "dense") st.nf = "NFdense";
  if (qp("ladder_rt") === "ratio") st.rt = "ratio";
  const fixedF = qp("ladder_f") !== null ? Math.min(1, Math.max(0, +qp("ladder_f"))) : null;

  // decoded walks, cached
  const WC = {};
  function walk(k) {
    if (WC[k]) return WC[k];
    const w = D.sets[k].walk;
    const u = B.b64(w.b64, Uint8Array);
    WC[k] = { n: w.n, dF: w.stride * w.cF, sw: w.stride, cF: w.cF, tr: [0, 1, 2].map((i) => u.subarray(i * w.n, (i + 1) * w.n)) };
    return WC[k];
  }
  const rows = () => [[st.nf, `${st.nf} L${st.L}`], [st.alt, `${st.alt} L${st.L}`]];
  const Fwin = () => Math.min(...rows().map(([, k]) => { const w = walk(k); return w.n * w.dF; }));

  // acceptance colour: pale (0) to ink (1)
  const A0 = [238, 241, 244], A1 = [31, 42, 54];
  const acol = (a) => `rgb(${A0.map((c, i) => Math.round(c + (A1[i] - c) * Math.pow(a, 0.8))).join(",")})`;
  const fmtE = (x) => {
    if (x < 1e4) return String(Math.round(x));
    const e = Math.floor(Math.log10(x)), m = x / Math.pow(10, e);
    return (m < 9.95 ? m.toFixed(1) : "10") + "×10^{" + e + "}";
  };
  const fmtHtml = (x) => fmtE(x).replace(/\^\{(\d+)\}/, "<sup>$1</sup>");
  const mean = (a) => a.reduce((s, x) => s + x, 0) / a.length;

  const svg = $("ladder-svg"), rsvg = $("ladder-rtsvg");
  const X0 = 118, X1 = 584;
  const ROWY = [52, 114];
  const STRIP = [[178, 226], [244, 292]]; // [top, bottom] of the two walk strips
  const SHAPES = ["circle", "square", "tri"];
  function marker(p, shape, x, y, r, col) {
    if (shape === "circle") return el(p, "circle", { cx: x, cy: y, r: r, fill: col, stroke: "#fff", "stroke-width": 1.3 });
    if (shape === "square") return el(p, "rect", { x: x - r * 0.9, y: y - r * 0.9, width: 1.8 * r, height: 1.8 * r, fill: col, stroke: "#fff", "stroke-width": 1.3 });
    return el(p, "path", { d: `M${x},${y - r * 1.15}L${x + r * 1.05},${y + r * 0.8}L${x - r * 1.05},${y + r * 0.8}Z`, fill: col, stroke: "#fff", "stroke-width": 1.3 });
  }
  let dyn = null, bx = null;

  let fade = false; // fade in only after a button press, so fixed frames and the first view render at once
  function drawStatic() {
    svg.innerHTML = "";
    const g = el(svg, "g", fade ? { style: "opacity:0;transition:opacity .35s" } : {});
    const sNF = D.sets[`${st.nf} L${st.L}`];
    const bmax = sNF.betas[sNF.betas.length - 1];
    bx = (b) => X0 + (Math.log(b) - Math.log(3)) / (Math.log(bmax) - Math.log(3)) * (X1 - X0);
    // acceptance legend
    const lx = 430;
    el(g, "text", { x: lx - 6, y: 15, "text-anchor": "end", "font-size": 11, fill: GRAY }, tr("交换接受率 0", "swap acceptance 0"));
    for (let i = 0; i < 20; i++) el(g, "rect", { x: lx + i * 6, y: 7, width: 6.2, height: 9, fill: acol(i / 19) });
    el(g, "text", { x: lx + 126, y: 15, "font-size": 11, fill: GRAY }, "1");
    // beta axis
    const ya = 140;
    el(g, "line", { x1: X0, x2: X1, y1: ya, y2: ya, stroke: INK, "stroke-width": 0.8 });
    [3, 4, 5, 7, 10, 15, 20].filter((b) => b < bmax * 0.93).concat([bmax]).forEach((b) => {
      el(g, "line", { x1: bx(b), x2: bx(b), y1: ya, y2: ya + 4, stroke: INK, "stroke-width": 0.8 });
      el(g, "text", { x: bx(b), y: ya + 15, "text-anchor": "middle", "font-size": 10.5, fill: b === bmax ? INK : GRAY }, b === bmax ? (+b.toFixed(2)).toString() : String(b));
    });
    el(g, "text", { x: X0 - 14, y: ya + 15, "text-anchor": "end", "font-size": 11, fill: INK }, tr("耦合 β", "coupling β"));
    // ladders
    rows().forEach(([m, k], j) => {
      const s = D.sets[k], y = ROWY[j], c = COL[m];
      el(g, "text", { x: 6, y: y - 3, "font-size": 12.5, "font-weight": 650, fill: c }, nm(m));
      el(g, "text", { x: 6, y: y + 13, "font-size": 11.5, fill: INK }, `R = ${s.R}`);
      for (let i = 0; i < s.R - 1; i++) {
        const xa = bx(s.betas[i]), xb = bx(s.betas[i + 1]);
        const r = el(g, "rect", { x: xa, y: y - 4.5, width: Math.max(0.6, xb - xa), height: 9, fill: acol(s.acc[i]) });
        el(r, "title", {}).textContent = `β ${s.betas[i]} → ${s.betas[i + 1]}: ${tr("接受率", "acceptance")} ${s.acc[i].toFixed(3)}`;
      }
      const gap = (bx(s.betas[s.R - 1]) - X0) / (s.R - 1);
      s.betas.forEach((b) => {
        if (gap > 7) el(g, "circle", { cx: bx(b), cy: y, r: Math.min(4, gap / 3.2), fill: "#fff", stroke: c, "stroke-width": 1.5 });
        else el(g, "line", { x1: bx(b), x2: bx(b), y1: y - 6, y2: y + 6, stroke: c, "stroke-width": 1 });
      });
    });
    // walk strips
    const fw = Fwin();
    rows().forEach(([m], j) => {
      const [t, b] = STRIP[j];
      el(g, "rect", { x: X0, y: t, width: X1 - X0, height: b - t, fill: "#f7f8fa" });
      el(g, "text", { x: 6, y: (t + b) / 2 + 4, "font-size": 12, "font-weight": 650, fill: COL[m] }, nm(m));
      el(g, "text", { x: X0 - 5, y: t + 8, "text-anchor": "end", "font-size": 10, fill: GRAY }, tr("目标", "target"));
      el(g, "text", { x: X0 - 5, y: b, "text-anchor": "end", "font-size": 10, fill: GRAY }, "β_{0}");
    });
    const yb = STRIP[1][1];
    const e = Math.floor(Math.log10(fw)), u = Math.pow(10, e);
    const step = fw / u > 5 ? u : fw / u > 2 ? u / 2 : u / 5;
    for (let v = 0; v <= fw * 1.0001; v += step) {
      const x = X0 + (v / fw) * (X1 - X0);
      el(g, "line", { x1: x, x2: x, y1: yb, y2: yb + 4, stroke: INK, "stroke-width": 0.8 });
      el(g, "text", { x: x, y: yb + 15, "text-anchor": "middle", "font-size": 10.5, fill: GRAY }, v === 0 ? "0" : fmtE(v));
    }
    el(g, "line", { x1: X0, x2: X1, y1: yb, y2: yb, stroke: INK, "stroke-width": 0.8 });
    el(g, "text", { x: (X0 + X1) / 2, y: yb + 31, "text-anchor": "middle", "font-size": 11.5, fill: INK }, tr("每条链的规范力计算次数", "gauge-force evaluations per chain"));
    dyn = el(svg, "g", {});
    if (fade) requestAnimationFrame(() => requestAnimationFrame(() => (g.style.opacity = 1)));
  }

  function drawDyn() {
    dyn.innerHTML = "";
    const fw = Fwin(), Fc = st.F * fw;
    const info = [];
    rows().forEach(([m, k], j) => {
      const s = D.sets[k], w = walk(k), c = COL[m];
      const kk = Math.min(w.n - 1, Math.floor(Fc / w.dF));
      const [t, b] = STRIP[j];
      const sx = (i) => X0 + ((i * w.dF) / fw) * (X1 - X0);
      const sy = (p) => b - (p / (s.R - 1)) * (b - t);
      const op = [1, 0.75, 0.5];
      w.tr.forEach((a, i) => {
        let d = "";
        for (let f = 0; f <= kk; f++) d += (f ? "L" : "M") + sx(f).toFixed(1) + "," + sy(a[f]).toFixed(1);
        el(dyn, "path", { d, fill: "none", stroke: c, "stroke-width": 1.1, "stroke-opacity": op[i] * 0.85 });
      });
      w.tr.forEach((a, i) => {
        marker(dyn, SHAPES[i], sx(kk), sy(a[kk]), 3.6, c).setAttribute("fill-opacity", op[i]);
        const xr = bx(s.betas[a[kk]]);
        el(dyn, "line", { x1: xr, x2: xr, y1: ROWY[j] - 7, y2: ROWY[j] - 15 - 7 * i, stroke: c, "stroke-width": 1 });
        marker(dyn, SHAPES[i], xr, ROWY[j] - 15 - 7 * i, 4.4, c).setAttribute("fill-opacity", op[i]);
      });
      info.push(kk * w.sw);
    });
    const xc = X0 + st.F * (X1 - X0);
    el(dyn, "line", { x1: xc, x2: xc, y1: STRIP[0][0] - 3, y2: STRIP[1][1], stroke: INK, "stroke-width": 0.7, "stroke-dasharray": "2 3" });
    return { Fc, fw, sweeps: info };
  }

  function readout(dynInfo) {
    const L = st.L, nf = D.sets[`NF L${L}`], nfd = D.sets[`NFdense L${L}`], nfs = D.sets[`${st.nf} L${L}`], al = D.sets[`${st.alt} L${L}`];
    const lam = (s) => s.Lambda.toFixed(1);
    const acc = (s) => mean(s.acc).toFixed(2);
    const lamNF = nfd.R !== nfs.R
      ? `Λ = ${lam(nfd)} ${tr(`（稠密阶梯，${nfd.R} 个副本）`, `(dense ladder, ${nfd.R} replicas)`)}`
      : `Λ = ${lam(nfd)}`;
    const best = D.best[String(L)];
    const bestTxt = best === st.alt ? tr("（此 L 上力计算最省的已接受对照）", " (cheapest accepted alternative at this L)") : "";
    const rt = (s) => `${fmtHtml(s.tau_meas)} / ${fmtHtml(s.tau_pred)}${tr(" 次扫描", " sweeps")} (${s.ratio.toFixed(1)}×)`;
    const fail = al.passed === false ? tr("，该组未通过冷热起点检验", ", set not accepted in the hot/cold check") : "";
    $("ladder-out").innerHTML =
      `L = ${L} · <b style="color:${COL.NF}">NF-APT</b> R = ${nfs.R}, ${tr("平均接受率", "mean acceptance")} ${acc(nfs)}, ${lamNF} · ` +
      `<b style="color:${COL[st.alt]}">${nm(st.alt)}</b>${bestTxt} R = ${al.R}, ${tr("平均接受率", "mean acceptance")} ${acc(al)}, Λ = ${lam(al)}<br>` +
      `${tr("往返时间 实测 / 预测", "round trip measured / predicted")}: NF-APT${nfs.R !== nf.R ? tr(`（运行用的阶梯，R = ${nf.R}）`, ` (ladder of the run, R = ${nf.R})`) : ""} ${rt(nf)} · ${nm(st.alt)} ${rt(al)}${fail}<br>` +
      `${tr("力计算", "gauge-force evaluations")} ${fmtHtml(dynInfo.Fc)} / ${fmtHtml(dynInfo.fw)} · ${tr("扫描数", "sweeps")} NF-APT ${dynInfo.sweeps[0]}, ${nm(st.alt)} ${dynInfo.sweeps[1]}`;
  }

  // ------------------------------------------------------------------ round-trip panel
  function drawRT() {
    rsvg.innerHTML = "";
    const x0 = 70, x1 = 470, y0 = 14, y1 = 150;
    const xs = (L) => x0 + ((L - 32) / 32) * (x1 - x0);
    const ratio = st.rt === "ratio";
    const [lo, hi] = ratio ? [1, 25] : [60, 3e5];
    const ys = (v) => y1 - (Math.log(v / lo) / Math.log(hi / lo)) * (y1 - y0);
    const yt = ratio ? [1, 2, 5, 10, 20] : [100, 1e3, 1e4, 1e5];
    B.axes(rsvg, x0, x1, y0, y1, D.Ls.map((L) => [L, String(L)]), yt.map((v) => [v, ratio ? String(v) : fmtE(v).replace("1.0×", "")]), xs, ys,
      "L", ratio ? tr("实测 / 预测", "measured / predicted") : tr("往返时间（扫描）", "round trip (sweeps)"));
    el(rsvg, "rect", { x: xs(st.L) - 9, y: y0, width: 18, height: y1 - y0, fill: "#eef6f4" });
    const ser = (m, key) => D.Ls.filter((L) => D.sets[`${m} L${L}`] && D.sets[`${m} L${L}`][key]).map((L) => [L, D.sets[`${m} L${L}`]]);
    const line = (pts, col, w, dash, opa) =>
      el(rsvg, "path", { d: pts.map((p, i) => (i ? "L" : "M") + p[0].toFixed(1) + "," + p[1].toFixed(1)).join(""), fill: "none", stroke: col, "stroke-width": w, "stroke-dasharray": dash || "none", "stroke-opacity": opa || 1 });
    const lab = [];
    if (ratio) {
      el(rsvg, "line", { x1: x0, x2: x1, y1: ys(1), y2: ys(1), stroke: INK, "stroke-dasharray": "4 3", "stroke-width": 0.9 });
      const order = ALTS.filter((m) => m !== st.alt).concat([st.alt, "NF"]);
      order.forEach((m) => {
        const hl = m === "NF" || m === st.alt, c = COL[m];
        const pts = ser(m, "ratio");
        line(pts.map(([L, s]) => [xs(L), ys(s.ratio)]), c, hl ? 2 : 1, null, hl ? 1 : 0.35);
        pts.forEach(([L, s]) => {
          const mk = el(rsvg, "circle", { cx: xs(L), cy: ys(s.ratio), r: hl ? 4 : 2.6, fill: s.passed ? c : "#fff", stroke: s.passed ? "#fff" : c, "stroke-width": 1.2, opacity: hl ? 1 : 0.45 });
          el(mk, "title", {}).textContent = `${nm(m)} L=${L}: ${s.ratio.toFixed(2)}`;
        });
        if (hl) { const [L, s] = pts[pts.length - 1]; lab.push([ys(s.ratio), nm(m), c]); }
      });
    } else {
      ["NF", st.alt].forEach((m) => {
        const c = COL[m], pts = ser(m, "tau_meas");
        line(pts.map(([L, s]) => [xs(L), ys(s.tau_pred)]), c, 1.3, "4 3");
        line(pts.map(([L, s]) => [xs(L), ys(s.tau_meas)]), c, 2);
        pts.forEach(([L, s]) => {
          el(rsvg, "circle", { cx: xs(L), cy: ys(s.tau_pred), r: 3.6, fill: "#fff", stroke: c, "stroke-width": 1.4 });
          const mk = el(rsvg, "circle", { cx: xs(L), cy: ys(s.tau_meas), r: 4.2, fill: s.passed ? c : "#fff", stroke: s.passed ? "#fff" : c, "stroke-width": 1.3 });
          el(mk, "title", {}).textContent = `${nm(m)} L=${L}: ${Math.round(s.tau_meas)} / ${Math.round(s.tau_pred)}`;
        });
        const [, s] = pts[pts.length - 1];
        lab.push([ys(s.tau_meas), nm(m) + tr(" 实测", " measured"), c]);
        lab.push([ys(s.tau_pred), nm(m) + tr(" 预测", " predicted"), c]);
      });
    }
    // direct labels at the right end, pushed apart
    lab.sort((a, b) => a[0] - b[0]);
    for (let i = 1; i < lab.length; i++) if (lab[i][0] - lab[i - 1][0] < 13) lab[i][0] = lab[i - 1][0] + 13;
    lab.forEach(([y, t, c]) => el(rsvg, "text", { x: x1 + 8, y: y + 4, "font-size": 11.5, fill: c }, t));
  }

  // ------------------------------------------------------------------ animation and controls
  function render() { readout(drawDyn()); }
  function full() { drawStatic(); drawRT(); render(); setPlay(); }
  const play = $("ladder-play");
  function setPlay() { play.textContent = st.playing ? tr("暂停", "pause") : st.F >= 1 ? tr("重放", "replay") : tr("播放", "play"); }
  const DUR = 22000;
  let last = 0;
  function tick(ts) {
    if (!st.playing) return;
    if (last) st.F = Math.min(1, st.F + (ts - last) / DUR);
    last = ts;
    if (st.F >= 1) { st.playing = false; setPlay(); }
    render();
    if (st.playing) requestAnimationFrame(tick);
  }
  function start() { if (st.F >= 1) st.F = 0; st.playing = true; last = 0; setPlay(); requestAnimationFrame(tick); }
  play.addEventListener("click", () => { if (st.playing) { st.playing = false; setPlay(); } else start(); });
  const press = (id, v) => document.querySelectorAll(`#${id} button`).forEach((b) => b.setAttribute("aria-pressed", b.dataset.v === String(v)));
  document.querySelectorAll("#ladder-L button, #ladder-m button, #ladder-nf button").forEach((b) => b.addEventListener("click", () => (fade = true), true));
  B.group("ladder-L", (v) => { st.L = +v; st.F = 0; full(); if (st.playing) start(); });
  B.group("ladder-m", (v) => { st.alt = v; st.F = 0; full(); if (st.playing) start(); });
  B.group("ladder-nf", (v) => { st.nf = v; st.F = 0; full(); if (st.playing) start(); });
  B.group("ladder-rt", (v) => { st.rt = v; drawRT(); });
  press("ladder-L", st.L); press("ladder-m", st.alt); press("ladder-nf", st.nf); press("ladder-rt", st.rt);
  if (fixedF !== null) st.F = fixedF;
  full();
  onLang(full);
  if (fixedF !== null) return;
  const io = new IntersectionObserver((es) => {
    if (es[0].isIntersecting && !st.playing && st.F === 0) { start(); io.disconnect(); }
  }, { threshold: 0.4 });
  io.observe(svg);
})();
