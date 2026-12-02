// Fig. equil: running estimate of chi_t / chi_t^exact vs cumulative gauge-force evaluations, hot and cold starts.
(function () {
  "use strict";
  const E = window.APT_EQUIL, B = window.BLOG;
  if (!E || !B || !document.getElementById("equil-svg")) return;
  const { $, el, tr, onLang, INK, GRAY } = B;
  const svg = $("equil-svg");
  const COL = { NF: "#1b8a7a", PT3: "#d9644a", PT: "#e0a03a", PTloc4: "#8e3b12", K1: "#8a94a0", K3: "#6b7480", K5: "#4a5361" };
  const NAME = {
    NF: ["NF-APT", "NF-APT"], PT3: ["PT 3 步", "PT, 3 steps"], PT: ["PT 5 步", "PT, 5 steps"], PTloc4: ["PT-4H", "PT-4H"],
    K1: ["APT K=1", "APT K=1"], K3: ["APT K=3", "APT K=3"], K5: ["APT K=5", "APT K=5"],
  };
  const ALL = ["PT", "PTloc4", "K1", "K3", "K5", "PT3", "NF"];
  const nm = (m) => tr(NAME[m][0], NAME[m][1]);
  const X0 = 62, X1 = 586, Y0 = 50, Y1 = 290, YB = 2, YTOP = 100, YLIN = 0.74; // linear 0..2 on the lower 74%, log 2..100 above
  const lg = Math.log10;
  let L = 64, mode = "best", prog = 1, playing = false, last = 0;

  const meths = () => (mode === "best" ? [E.best[`${L}_hot`].m, "NF"] : ALL);
  function dom() {
    let hi = 0;
    meths().forEach((m) => ["hot", "cold"].forEach((s) => {
      const d = E.sets[`${m}_${L}_${s}`];
      hi = Math.max(hi, d.t[d.t.length - 1] * d.F);
    }));
    return [2, Math.ceil(lg(hi))];
  }
  const sci = (v) => {
    const e = Math.floor(lg(v)), m = v / Math.pow(10, e);
    return `${m.toFixed(1)}×10<sup>${e}</sup>`;
  };

  function draw() {
    svg.innerHTML = "";
    const [lo, hi] = dom();
    const xs = (f) => X0 + ((lg(f) - lo) / (hi - lo)) * (X1 - X0);
    const ys = (v) => (v <= YB ? Y1 - (v / YB) * YLIN * (Y1 - Y0) : Y1 - (YLIN + (1 - YLIN) * Math.min(1, lg(v / YB) / lg(YTOP / YB))) * (Y1 - Y0));
    const xcur = lo + prog * (hi - lo); // log10 of the force budget shown so far
    // band and exact line
    el(svg, "rect", { x: X0, y: ys(1.1), width: X1 - X0, height: ys(0.9) - ys(1.1), fill: "#e9ecef" });
    el(svg, "rect", { x: X0, y: Y0, width: X1 - X0, height: ys(YB) - Y0, fill: "#fafbfc" });
    el(svg, "text", { x: X1 - 6, y: Y0 + 12, "text-anchor": "end", "font-size": 10.5, fill: GRAY }, tr("2 以上为对数刻度", "log scale above 2"));
    [0, 0.5, 1, 1.5, 2, 10, 100].forEach((v) => {
      el(svg, "line", { x1: X0, x2: X1, y1: ys(v), y2: ys(v), stroke: "#f1f3f5" });
      el(svg, "text", { x: X0 - 6, y: ys(v) + 4, "text-anchor": "end", "font-size": 10.5, fill: GRAY }, String(v));
    });
    el(svg, "line", { x1: X0, x2: X1, y1: ys(1), y2: ys(1), stroke: "#1f2a36", "stroke-dasharray": "5 4", "stroke-width": 1.2 });
    el(svg, "text", { x: X1 - 2, y: ys(1.1) - 4, "text-anchor": "end", "font-size": 10.5, fill: INK }, tr("精确值 ±10%", "exact ±10%"));
    for (let e = lo; e <= hi; e++)
      el(svg, "text", { x: xs(Math.pow(10, e)), y: Y1 + 15, "text-anchor": "middle", "font-size": 10.5, fill: GRAY }, `10^{${e}}`);
    el(svg, "line", { x1: X0, x2: X1, y1: Y1, y2: Y1, stroke: INK, "stroke-width": 0.8 });
    el(svg, "line", { x1: X0, x2: X0, y1: Y0, y2: Y1, stroke: INK, "stroke-width": 0.8 });
    el(svg, "text", { x: (X0 + X1) / 2, y: Y1 + 56, "text-anchor": "middle", "font-size": 11.5, fill: INK }, tr("每个拷贝累计的规范力次数", "gauge-force evaluations per copy"));
    const ym = (Y0 + Y1) / 2;
    el(svg, "text", { x: X0 - 40, y: ym, "text-anchor": "middle", "font-size": 11.5, fill: INK, transform: `rotate(-90 ${X0 - 40} ${ym})` }, "χ_{t} / χ_{t}^{exact}");
    // legend
    const ms = meths(), show = ms.slice().sort((a, b) => (a === "NF" ? 1 : 0) - (b === "NF" ? 1 : 0));
    const leg = mode === "best" ? ["NF", ms[0]] : ["NF", "PT3", "PT", "PTloc4", "K1", "K3", "K5"];
    leg.forEach((m, i) => {
      const row = i < 4 ? 0 : 1, col = i < 4 ? i : i - 4, x = X0 + 4 + col * 112, y = 12 + row * 17;
      el(svg, "line", { x1: x, x2: x + 18, y1: y, y2: y, stroke: COL[m], "stroke-width": m === "NF" ? 3 : 2 });
      el(svg, "text", { x: x + 23, y: y + 4, "font-size": 11.5, fill: m === "NF" ? COL.NF : INK, "font-weight": m === "NF" ? 700 : 400 }, nm(m));
    });
    const sx = X0 + 4 + (mode === "best" ? 2 : 3) * 112, sy = mode === "best" ? 12 : 29;
    [["hot", "6 4", tr("热启动", "hot")], ["cold", null, tr("冷启动", "cold")]].forEach(([s, da, lab], i) => {
      const x = sx + i * 70, y = sy;
      const a = { x1: x, x2: x + 18, y1: y, y2: y, stroke: INK, "stroke-width": 1.6 };
      if (da) a["stroke-dasharray"] = da;
      el(svg, "line", a);
      el(svg, "text", { x: x + 23, y: y + 4, "font-size": 11.5, fill: INK }, lab);
    });
    // clip region for curves
    const cid = "equil-clip";
    const defs = el(svg, "defs", {});
    const cp = el(defs, "clipPath", { id: cid });
    el(cp, "rect", { x: X0, y: Y0 - 2, width: X1 - X0, height: Y1 - Y0 + 2 });
    const g = el(svg, "g", { "clip-path": `url(#${cid})` });
    show.forEach((m) => {
      const nf = m === "NF", thin = mode === "all" && !nf && m !== "PT3";
      ["hot", "cold"].forEach((s) => {
        const d = E.sets[`${m}_${L}_${s}`];
        let path = "";
        for (let i = 0; i < d.t.length; i++) {
          const f = d.t[i] * d.F;
          if (lg(f) > xcur) break;
          path += (path ? "L" : "M") + xs(f).toFixed(1) + "," + ys(d.ys[i]).toFixed(1);
        }
        if (!path) return;
        const a = { d: path, fill: "none", stroke: COL[m], "stroke-width": nf ? 2.6 : thin ? 1.1 : 1.8, opacity: thin ? 0.7 : 1, "stroke-linejoin": "round" };
        if (s === "hot") a["stroke-dasharray"] = nf ? "7 4" : "5 4";
        el(g, "path", a);
      });
    });
    // crossing markers on the axis (after the cursor passes them), with 68% bootstrap bars
    const tri = [];
    show.forEach((m) => ["hot", "cold"].forEach((s) => {
      const d = E.sets[`${m}_${L}_${s}`];
      if (d.tc === null || lg(d.tc * d.F) > xcur + 1e-9) return;
      tri.push({ m, s, d });
    }));
    tri.forEach(({ m, s, d }) => {
      if (m !== "NF" && m !== E.best[`${L}_${s}`].m) return;
      const x = xs(d.tc * d.F), yb = Y1 + 24 + (m === "NF" ? 0 : 12) + (s === "hot" ? -2 : 2);
      const lo68 = d.tc68[0] !== null ? xs(d.tc68[0] * d.F) : x, hi68 = d.tc68[1] !== null ? xs(d.tc68[1] * d.F) : X1;
      el(svg, "line", { x1: lo68, x2: Math.min(hi68, X1), y1: yb, y2: yb, stroke: COL[m], "stroke-width": 2, opacity: 0.5 });
      if (d.tc68[1] === null) el(svg, "path", { d: `M${X1 - 5},${yb - 3}L${X1},${yb}L${X1 - 5},${yb + 3}`, fill: "none", stroke: COL[m], "stroke-width": 1.4 });
      const t = el(svg, "path", { d: `M${x},${yb - 5}l-4.5,8h9z`, fill: s === "cold" ? COL[m] : "#fff", stroke: COL[m], "stroke-width": 1.5 });
      el(t, "title", {}).textContent = `${NAME[m][1]}, ${s} start: within 10% after ${Math.round(d.tc * d.F)} forces (${d.tc} sweeps)`;
    });
    readout(xcur);
    $("equil-play").textContent = playing ? tr("暂停", "pause") : prog >= 1 ? tr("重放", "replay") : tr("播放", "play");
  }

  function readout(xcur) {
    const bh = E.best[`${L}_hot`], bc = E.best[`${L}_cold`];
    if (prog < 1) {
      const done = (m, s) => {
        const d = E.sets[`${m}_${L}_${s}`];
        return d.tc !== null && lg(d.tc * d.F) <= xcur;
      };
      const n = [["NF", "hot"], ["NF", "cold"], [bh.m, "hot"], [bc.m, "cold"]].filter(([m, s]) => done(m, s)).length;
      $("equil-out").innerHTML = tr(
        `已用 ${sci(Math.pow(10, xcur))} 次规范力，四条曲线里 ${n} 条进入了精确值 ±10%。`,
        `${sci(Math.pow(10, xcur))} gauge-force evaluations so far, ${n} of the four curves have entered the ±10% band.`
      );
      return;
    }
    $("equil-out").innerHTML = tr(
      `L = ${L} 时，NF-APT 在 ${sci(bh.nf)}（热）和 ${sci(bc.nf)}（冷）次规范力后进入精确值 ±10%，${nm(bh.m)} 要 ${sci(bh.alt)} 和 ${sci(bc.alt)} 次。<b style="color:${COL.NF}">NF-APT 少用 ${bh.ratio.toFixed(1)} 倍和 ${bc.ratio.toFixed(1)} 倍</b>。`,
      `L = ${L}. NF-APT enters the ±10% band after ${sci(bh.nf)} (hot) and ${sci(bc.nf)} (cold) gauge-force evaluations, ${nm(bh.m)} after ${sci(bh.alt)} and ${sci(bc.alt)}. <b style="color:${COL.NF}">NF-APT needs ${bh.ratio.toFixed(1)} and ${bc.ratio.toFixed(1)} times fewer</b>.`
    );
  }

  function tick(ts) {
    if (!playing) return;
    if (ts - last > 30) {
      last = ts;
      prog = Math.min(1, prog + 0.006);
      if (prog >= 1) playing = false;
      draw();
    }
    if (playing) requestAnimationFrame(tick);
  }
  function play() {
    if (prog >= 1) prog = 0;
    playing = true;
    requestAnimationFrame(tick);
  }
  $("equil-play").addEventListener("click", () => {
    if (playing) {
      playing = false;
      draw();
    } else play();
  });
  const seg = (id, f) =>
    document.querySelectorAll(`#${id} button`).forEach((b) =>
      b.addEventListener("click", () => {
        document.querySelectorAll(`#${id} button`).forEach((x) => x.setAttribute("aria-pressed", x === b));
        f(b.dataset.v);
      })
    );
  seg("equil-L", (v) => {
    L = +v;
    prog = 0;
    play();
  });
  seg("equil-set", (v) => {
    mode = v;
    if (!playing) draw();
  });
  onLang(draw);

  const q = location.search;
  const qL = q.match(/equil_L=(32|46|64)/), qx = q.match(/equil_x=([\d.]+)/), qa = /equil_all/.test(q);
  if (qL) L = +qL[1];
  if (qa) mode = "all";
  document.querySelectorAll("#equil-L button").forEach((b) => b.setAttribute("aria-pressed", +b.dataset.v === L));
  document.querySelectorAll("#equil-set button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.v === mode));
  if (qL || qx || qa) {
    if (qx) prog = Math.max(0, Math.min(1, +qx[1]));
    draw();
    return;
  }
  draw();
  const io = new IntersectionObserver((es) => {
    if (es[0].isIntersecting) {
      io.disconnect();
      prog = 0;
      play();
    }
  }, { threshold: 0.5 });
  io.observe(svg);
})();
