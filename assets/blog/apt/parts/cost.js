// Fig. cost: two accounts. Cost per independent sample vs L, gauge-force evaluations <-> GPU seconds (animated toggle).
(function () {
  "use strict";
  const C = window.APT_COST, B = window.BLOG;
  if (!C || !B || !document.getElementById("cost-svg")) return;
  const { $, el, tr, onLang, INK, GRAY } = B;
  const svg = $("cost-svg");
  const COL = { NF: "#1b8a7a", PT3: "#d9644a", PT: "#e0a03a", PTloc4: "#8e3b12", K1: "#8a94a0", K3: "#6b7480", K5: "#4a5361", PTt: "#d9644a" };
  const NAME = {
    NF: ["NF-APT", "NF-APT"], PT3: ["PT 3 步", "PT, 3 steps"], PT: ["PT 5 步", "PT, 5 steps"], PTloc4: ["PT-4H", "PT-4H"],
    K1: ["APT K=1", "APT K=1"], K3: ["APT K=3", "APT K=3"], K5: ["APT K=5", "APT K=5"], PTt: ["调优的 PT", "tuned PT"],
  };
  const ORDER = ["PT3", "PT", "PTloc4", "K1", "K3", "K5", "PTt", "NF"];
  const nm = (m) => tr(NAME[m][0], NAME[m][1]);
  const X0 = 74, X1 = 584, Y0 = 62, Y1 = 312;
  const LS = C.Ls, lx = (L) => Math.log(L);
  const xl = lx(30.5), xh = lx(67);
  const xs = (L) => X0 + ((lx(L) - xl) / (xh - xl)) * (X1 - X0);
  const DOM = { f: [3, 6], s: [-2, 2] }; // log10 ranges
  const lg = Math.log10;
  let u = 0, selL = 64, hovL = null, anim = null;

  function ys(vf, vs) {
    const v = (1 - u) * lg(vf) + u * lg(vs);
    const lo = (1 - u) * DOM.f[0] + u * DOM.s[0], hi = (1 - u) * DOM.f[1] + u * DOM.s[1];
    return Y1 - ((v - lo) / (hi - lo)) * (Y1 - Y0);
  }
  const sci = (v) => {
    if (v >= 1e4) {
      const e = Math.floor(lg(v)), m = v / Math.pow(10, e);
      return `${m.toFixed(1)}×10<sup>${e}</sup>`;
    }
    return v >= 100 ? Math.round(v).toString() : v.toPrecision(2);
  };
  const diamond = (x, y, r) => `M${x},${y - r}L${x + r},${y}L${x},${y + r}L${x - r},${y}Z`;
  const r1 = (x) => (x >= 10 ? Math.round(x).toString() : x.toFixed(1));

  function draw() {
    svg.innerHTML = "";
    const L0 = hovL || selL;
    // selected column
    el(svg, "rect", { x: xs(L0) - 14, y: Y0 - 4, width: 28, height: Y1 - Y0 + 4, fill: "#eef6f4" });
    // y ticks of both accounts, cross-faded
    const g = el(svg, "g", {});
    [["f", 1 - Math.min(1, 2 * u)], ["s", Math.max(0, 2 * u - 1)]].forEach(([k, op]) => {
      if (op <= 0) return;
      for (let e = DOM[k][0]; e <= DOM[k][1]; e++) {
        const vf = k === "f" ? Math.pow(10, e) : null;
        const y = k === "f" ? Y1 - ((e - DOM.f[0]) / (DOM.f[1] - DOM.f[0])) * (Y1 - Y0) : Y1 - ((e - DOM.s[0]) / (DOM.s[1] - DOM.s[0])) * (Y1 - Y0);
        el(g, "line", { x1: X0, x2: X1, y1: y, y2: y, stroke: "#eceef1", opacity: op });
        el(g, "text", { x: X0 - 6, y: y + 4, "text-anchor": "end", "font-size": 10.5, fill: GRAY, opacity: op }, e === 0 ? "1" : e === 1 ? "10" : `10^{${e}}`);
        void vf;
      }
    });
    LS.forEach((L) => el(svg, "text", { x: xs(L), y: Y1 + 15, "text-anchor": "middle", "font-size": 10.5, fill: GRAY }, String(L)));
    el(svg, "line", { x1: X0, x2: X1, y1: Y1, y2: Y1, stroke: INK, "stroke-width": 0.8 });
    el(svg, "line", { x1: X0, x2: X0, y1: Y0 - 4, y2: Y1, stroke: INK, "stroke-width": 0.8 });
    el(svg, "text", { x: (X0 + X1) / 2, y: Y1 + 34, "text-anchor": "middle", "font-size": 11.5, fill: INK }, tr("格子边长 L", "lattice size L"));
    const yl = u < 0.5 ? tr("规范力次数 / 独立样本", "gauge forces per sample") : tr("GPU 秒 / 独立样本", "GPU s per sample");
    const ym = (Y0 + Y1) / 2;
    el(svg, "text", { x: X0 - 48, y: ym, "text-anchor": "middle", "font-size": 11.5, fill: INK, transform: `rotate(-90 ${X0 - 48} ${ym})` }, yl);
    // legend (two rows)
    ORDER.forEach((m, i) => {
      const row = i < 4 ? 0 : 1, col = i < 4 ? i : i - 4;
      const x = X0 + 6 + col * 128, y = 14 + row * 18;
      if (m !== "PTt") el(svg, "line", { x1: x, x2: x + 18, y1: y, y2: y, stroke: COL[m], "stroke-width": m === "NF" ? 3 : 1.5 });
      if (m === "PTt") el(svg, "path", { d: diamond(x + 9, y, 4.2), fill: "#fff", stroke: COL[m], "stroke-width": 1.5 });
      else el(svg, "circle", { cx: x + 9, cy: y, r: m === "NF" ? 4 : 3, fill: COL[m] });
      el(svg, "text", { x: x + 24, y: y + 4, "font-size": 11.5, fill: m === "NF" ? COL.NF : INK, "font-weight": m === "NF" ? 700 : 400 }, nm(m));
    });
    // series: alternatives first, NF on top. Lines only between neighbouring accepted L.
    ORDER.forEach((m) => {
      const P = C.pts.filter((p) => p.m === m).sort((a, b) => a.L - b.L);
      const nf = m === "NF", col = COL[m];
      for (let i = 1; i < P.length; i++) {
        if (LS.indexOf(P[i].L) !== LS.indexOf(P[i - 1].L) + 1) continue;
        el(svg, "line", { x1: xs(P[i - 1].L), x2: xs(P[i].L), y1: ys(P[i - 1].f, P[i - 1].s), y2: ys(P[i].f, P[i].s), stroke: col, "stroke-width": nf ? 3 : 1.3, opacity: nf ? 1 : 0.85 });
      }
      P.forEach((p) => {
        const x = xs(p.L) + (nf ? 0 : (ORDER.indexOf(m) - 2.5) * 1.6);
        const lo = ys(p.flo, p.slo), hi = ys(p.fhi, p.shi), y = ys(p.f, p.s);
        el(svg, "line", { x1: x, x2: x, y1: lo, y2: hi, stroke: col, "stroke-width": nf ? 1.8 : 1.1, opacity: 0.8 });
        const c = m === "PTt" ? el(svg, "path", { d: diamond(x, y, 5), fill: "#fff", stroke: col, "stroke-width": 1.6 })
          : el(svg, "circle", { cx: x, cy: y, r: nf ? 5.5 : 3.6, fill: col, stroke: "#fff", "stroke-width": nf ? 1.5 : 1 });
        el(c, "title", {}).textContent = `${NAME[m][1]}, L = ${p.L}: ${Math.round(p.f)} forces, ${p.s.toPrecision(3)} s (${p.dev}) per independent sample`;
      });
    });
    // NF label near its last point
    const a40 = C.pts.find((p) => p.m === "NF" && p.L === 40), a46 = C.pts.find((p) => p.m === "NF" && p.L === 46);
    const xm = (xs(40) + xs(46)) / 2, ymid = (ys(a40.f, a40.s) + ys(a46.f, a46.s)) / 2;
    el(svg, "text", { x: xm, y: ymid + (u < 0.5 ? 22 : -14), "text-anchor": "middle", "font-size": 12, "font-weight": 700, fill: COL.NF }, "NF-APT");
    readout(L0);
  }


  // decomposition: forces per independent sample = forces per sweep x 2 tau_int
  function drawSplit() {
    const sv = $("cost-split");
    if (!sv || !C.split) return;
    sv.innerHTML = "";
    const P = [[70, 300, [1, 4], tr("自相关时间 τ_{int}（sweep）", "autocorrelation time τ_{int} (sweeps)"), "tau"],
               [370, 590, [1, 4], tr("每个 sweep 的力", "forces per sweep"), "fps"]];
    const Y0s = 22, Y1s = 170;
    P.forEach(([x0, x1, dom, title, key]) => {
      const xsp = (L) => x0 + ((lx(L) - xl) / (xh - xl)) * (x1 - x0);
      const ysp = (v) => Y1s - ((lg(v) - dom[0]) / (dom[1] - dom[0])) * (Y1s - Y0s);
      for (let e = dom[0]; e <= dom[1]; e++) {
        el(sv, "line", { x1: x0, x2: x1, y1: ysp(10 ** e), y2: ysp(10 ** e), stroke: "#eceef1" });
        el(sv, "text", { x: x0 - 6, y: ysp(10 ** e) + 4, "text-anchor": "end", "font-size": 10.5, fill: GRAY }, e === 1 ? "10" : `10^{${e}}`);
      }
      el(sv, "line", { x1: x0, x2: x1, y1: Y1s, y2: Y1s, stroke: INK, "stroke-width": 0.8 });
      el(sv, "line", { x1: x0, x2: x0, y1: Y0s, y2: Y1s, stroke: INK, "stroke-width": 0.8 });
      [32, 46, 64].forEach((L) => el(sv, "text", { x: xsp(L), y: Y1s + 14, "text-anchor": "middle", "font-size": 10.5, fill: GRAY }, String(L)));
      el(sv, "text", { x: (x0 + x1) / 2, y: Y1s + 30, "text-anchor": "middle", "font-size": 11, fill: INK }, "L");
      el(sv, "text", { x: x0, y: Y0s - 8, "font-size": 11.5, "font-weight": 600, fill: INK }, title);
      ["PT3", "PT", "PTloc4", "K1", "K3", "K5", "NF"].forEach((m) => {
        const Q = C.split.filter((p) => p.m === m).sort((a, b) => a.L - b.L), nf = m === "NF", col = COL[m];
        const d = Q.map((p, i) => (i ? "L" : "M") + xsp(p.L).toFixed(1) + "," + ysp(p[key]).toFixed(1)).join("");
        el(sv, "path", { d, fill: "none", stroke: col, "stroke-width": nf ? 2.6 : 1.2, opacity: nf ? 1 : 0.8 });
        Q.forEach((p) => {
          if (key === "tau") el(sv, "line", { x1: xsp(p.L), x2: xsp(p.L), y1: ysp(p.tlo), y2: ysp(p.thi), stroke: col, "stroke-width": nf ? 1.6 : 1, opacity: nf ? 1 : 0.7 });
          const c = el(sv, "circle", { cx: xsp(p.L), cy: ysp(p[key]), r: nf ? 3.6 : 2.4, fill: col });
          el(c, "title", {}).textContent = `${nm(m)} L=${p.L}: ${Math.round(p[key])}`;
        });
      });
    });
  }

  function readout(L) {
    const r = C.ratio[L], nf = C.pts.find((p) => p.m === "NF" && p.L === L);
    const alts = C.pts.filter((p) => p.m !== "NF" && p.L === L);
    const sec = u >= 0.5;
    const key = sec ? "s" : "f";
    const rank = 1 + alts.filter((p) => p[key] < nf[key]).length, n = alts.length + 1;
    const pos = rank === 1 ? tr("最便宜", "cheapest") : rank === n ? tr("最贵", "most expensive") : tr(`第 ${rank} 便宜`, `rank ${rank}`);
    const iv = (a, f) => `${f(a[0])} ${tr("到", "to")} ${f(a[1])}`;
    if (!sec) {
      const a = alts.find((p) => p.m === r.fm), f1 = (x) => x.toFixed(1);
      $("cost-out").innerHTML = tr(
        `L = ${L} 时，NF-APT 每个独立样本 ${sci(nf.f)} 次规范力，最便宜的其他方法（${nm(r.fm)}）要 ${sci(a.f)} 次。<b style="color:${COL.NF}">NF-APT 便宜 ${r.f.toFixed(1)} 倍</b>（68% 区间 ${iv(r.f68, f1)}，95% 区间 ${iv(r.f95, f1)}），在 ${n} 个方法里${pos}。`,
        `L = ${L}. NF-APT needs ${sci(nf.f)} gauge-force evaluations per independent sample, the cheapest other method (${nm(r.fm)}) ${sci(a.f)}. <b style="color:${COL.NF}">NF-APT is ${r.f.toFixed(1)} times cheaper</b> (68% interval ${iv(r.f68, f1)}, 95% interval ${iv(r.f95, f1)}), ${pos} of ${n} methods.`
      );
    } else {
      const a = alts.find((p) => p.m === r.sm);
      $("cost-out").innerHTML = tr(
        `L = ${L} 时，NF-APT 每个独立样本 ${sci(nf.s)} 秒（${nf.dev}），最便宜的其他方法（${nm(r.sm)}）要 ${sci(a.s)} 秒（${a.dev}）。<b style="color:#d9644a">NF-APT 贵 ${r1(r.s)} 倍</b>（68% 区间 ${iv(r.s68, r1)}），在 ${n} 个方法里${pos}。`,
        `L = ${L}. NF-APT needs ${sci(nf.s)} s (${nf.dev}) per independent sample, the cheapest other method (${nm(r.sm)}) ${sci(a.s)} s (${a.dev}). <b style="color:#d9644a">NF-APT is ${r1(r.s)} times more expensive</b> (68% interval ${iv(r.s68, r1)}), ${pos} of ${n} methods.`
      );
    }
  }

  function setMode(m, instant) {
    document.querySelectorAll("#cost-mode button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.v === m));
    const target = m === "s" ? 1 : 0;
    if (anim) cancelAnimationFrame(anim);
    if (instant) {
      u = target;
      draw();
      return;
    }
    const u0 = u, t0 = performance.now(), T = 1400;
    const step = (ts) => {
      const k = Math.min(1, (ts - t0) / T), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      u = u0 + (target - u0) * e;
      draw();
      if (k < 1) anim = requestAnimationFrame(step);
    };
    anim = requestAnimationFrame(step);
  }
  document.querySelectorAll("#cost-mode button").forEach((b) => b.addEventListener("click", () => setMode(b.dataset.v)));
  function setL(L) {
    selL = L;
    document.querySelectorAll("#cost-L button").forEach((b) => b.setAttribute("aria-pressed", +b.dataset.v === L));
    draw();
  }
  document.querySelectorAll("#cost-L button").forEach((b) => b.addEventListener("click", () => setL(+b.dataset.v)));
  function nearestL(ev) {
    const pt = svg.createSVGPoint();
    pt.x = ev.clientX;
    pt.y = ev.clientY;
    const p = pt.matrixTransform(svg.getScreenCTM().inverse());
    if (p.x < X0 - 10 || p.x > X1 + 10 || p.y < Y0 - 10 || p.y > Y1 + 20) return null;
    return LS.reduce((a, L) => (Math.abs(xs(L) - p.x) < Math.abs(xs(a) - p.x) ? L : a), LS[0]);
  }
  svg.addEventListener("mousemove", (ev) => {
    const L = nearestL(ev);
    if (L !== hovL) {
      hovL = L;
      draw();
    }
  });
  svg.addEventListener("mouseleave", () => {
    hovL = null;
    draw();
  });
  svg.addEventListener("click", (ev) => {
    const L = nearestL(ev);
    if (L) setL(L);
  });
  onLang(draw);

  const q = location.search;
  const qL = q.match(/cost_L=(\d+)/), qm = q.match(/cost_mode=([fs])/), qu = q.match(/cost_u=([\d.]+)/);
  if (qL && LS.includes(+qL[1])) selL = +qL[1];
  document.querySelectorAll("#cost-L button").forEach((b) => b.setAttribute("aria-pressed", +b.dataset.v === selL));
  if (qm || qu) {
    if (qm) setMode(qm[1], true);
    if (qu) {
      u = Math.max(0, Math.min(1, +qu[1]));
      draw();
    }
    return;
  }
  draw();
  // in view: show the force account, then let NF-APT move to the GPU-time account once
  const io = new IntersectionObserver((es) => {
    if (es[0].isIntersecting) {
      io.disconnect();
      setTimeout(() => {
        if (u === 0) setMode("s");
      }, 1800);
    }
  }, { threshold: 0.6 });
  io.observe(svg);
  drawSplit();
  onLang(drawSplit);
})();
