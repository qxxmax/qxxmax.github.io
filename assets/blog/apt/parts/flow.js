// flow.js: why the map helps. (a) forward/reverse work histograms, plain swap vs flow map, animated per configuration.
// (b) measured NF-APT swap acceptance on every ladder vs the plain-swap acceptance between the same couplings.
(function () {
  "use strict";
  const D = window.APT_FLOW, B = window.BLOG;
  if (!D || !B || !B.$("flow-svg")) return;
  const { $, el, tr, onLang, axes, TEAL, CORAL, INK, GRAY } = B;
  const S = D.summ;
  const svg = $("flow-svg"), svg2 = $("flow-svg2");
  let t = 1, Lsel = 64, playing = false;

  const sci = (v, d) => {
    const e = Math.floor(Math.log10(v)), m = v / Math.pow(10, e);
    return `${m.toFixed(d === undefined ? 1 : d)}×10^{${e}}`;
  };
  const mix = (a, b, f) => {
    const p = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
    const A = p(a), C = p(b);
    return "#" + A.map((v, i) => Math.round(v + (C[i] - v) * f).toString(16).padStart(2, "0")).join("");
  };
  const ease = (x) => (x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2);

  // ------------------------------------------------------------------ (a) work histograms
  const X0 = 62, X1 = 584, Y0 = 34, Y1 = 226, WLO = 248, WHI = 324, BW = 1;
  const xs = (w) => X0 + ((w - WLO) / (WHI - WLO)) * (X1 - X0);
  const NB = Math.round((WHI - WLO) / BW);
  const hist = (arr) => {
    const h = new Array(NB).fill(0);
    arr.forEach((w) => {
      const k = Math.floor((w - WLO) / BW);
      if (k >= 0 && k < NB) h[k]++;
    });
    return h.map((c) => c / (arr.length * BW));
  };
  const YMAX = 0.25;
  const ys = (p) => Y1 - (p / YMAX) * (Y1 - Y0);
  const mean = (a) => a.reduce((s, v) => s + v, 0) / a.length;
  function works(f) {
    const F = D.WF.map((v, i) => D.WF0[i] + (v - D.WF0[i]) * f);
    const R = D.WR.map((v, i) => -(D.WR0[i] + (v - D.WR0[i]) * f)); // -W_R
    return [F, R];
  }
  function path(h) {
    let d = `M${xs(WLO)},${ys(0)}`;
    h.forEach((p, k) => {
      d += `L${xs(WLO + k * BW)},${ys(p)}L${xs(WLO + (k + 1) * BW)},${ys(p)}`;
    });
    return d + `L${xs(WHI)},${ys(0)}`;
  }
  function drawA() {
    svg.innerHTML = "";
    const xt = [];
    for (let w = 250; w <= 320; w += 10) xt.push([w, String(w)]);
    const yt = [0, 0.05, 0.1, 0.15, 0.2, 0.25].map((v) => [v, v === 0 ? "0" : v.toFixed(2)]);
    axes(svg, X0, X1, Y0, Y1, xt, yt, xs, ys, tr("功 W_{F} 与 −W_{R}", "work W_{F} and −W_{R}"), tr("概率密度", "probability density"));
    const f = ease(t), col = mix(CORAL, TEAL, f);
    const [F, R] = works(f);
    const hF = hist(F), hR = hist(R);
    el(svg, "path", { d: path(hF), fill: col, "fill-opacity": 0.45, stroke: col, "stroke-width": 1.2 });
    el(svg, "path", { d: path(hR), fill: "none", stroke: col, "stroke-width": 1.8 });
    // Delta F (Crooks crossing)
    const dF = 0.5 * (S.dF_fwd + S.dF_rev);
    el(svg, "line", { x1: xs(dF), x2: xs(dF), y1: Y0 + 14, y2: Y1, stroke: INK, "stroke-dasharray": "4 3", "stroke-width": 1 });
    el(svg, "text", { x: xs(dF), y: Y0 + 8, "text-anchor": "middle", "font-size": 11, fill: INK }, "ΔF");
    // gap arrow between the means
    const mF = mean(F), mR = mean(R), ya = Y1 - 18;
    el(svg, "line", { x1: xs(mR), x2: xs(mF), y1: ya, y2: ya, stroke: INK, "stroke-width": 1 });
    [mR, mF].forEach((m) => el(svg, "line", { x1: xs(m), x2: xs(m), y1: ya - 4, y2: ya + 4, stroke: INK, "stroke-width": 1 }));
    // labels above the peaks
    const lab = (m, h, s, anchor, dx) =>
      el(svg, "text", { x: xs(m) + dx, y: ys(Math.max(...h)) - 6, "text-anchor": anchor, "font-size": 12, fill: col, "font-weight": 600 }, s);
    lab(mR, hR, "−W_{R}", "end", -6);
    lab(mF, hF, "W_{F}", "start", 6);
    // legend (top left, empty in both states)
    const lx = X0 + 14, ly = Y0 + 4;
    el(svg, "rect", { x: lx, y: ly - 8, width: 14, height: 9, fill: col, "fill-opacity": 0.45, stroke: col });
    el(svg, "text", { x: lx + 20, y: ly, "font-size": 10.5, fill: INK }, tr("正向，x 从 β_{ℓ} 出发", "forward, x from β_{ℓ}"));
    el(svg, "rect", { x: lx, y: ly + 8, width: 14, height: 9, fill: "none", stroke: col, "stroke-width": 1.6 });
    el(svg, "text", { x: lx + 20, y: ly + 16, "font-size": 10.5, fill: INK }, tr("反向，y 从 β_{h} 出发", "reverse, y from β_{h}"));
    const gap = mF - mR;
    $("flow-out").innerHTML =
      tr("间距 ⟨W<sub>F</sub>⟩+⟨W<sub>R</sub>⟩ = ", "gap ⟨W<sub>F</sub>⟩+⟨W<sub>R</sub>⟩ = ") +
      `<b>${gap.toFixed(1)}</b> · ` +
      tr("平均接受率 ", "mean acceptance ") +
      `<span style="color:${CORAL}">${tr("普通交换", "plain swap")} ${sci(S.acc_plain_exact).replace(/\^\{(-?\d+)\}/, "<sup>$1</sup>")}</span>` +
      " → " +
      `<span style="color:${TEAL}">${tr("流映射", "flow map")} <b>${S.acc_flow.toFixed(2)}</b></span>` +
      tr(`（生产运行中这一对是 ${S.acc_prod.toFixed(2)}）`, ` (this pair in the production run ${S.acc_prod.toFixed(2)})`);
    document.querySelectorAll("#flow-mode button").forEach((b) => b.setAttribute("aria-pressed", String(+b.dataset.v === Math.round(t))));
  }

  // ------------------------------------------------------------------ (b) acceptance on all ladders
  const P0 = 62, P1 = 584, Q0 = 14, Q1 = 186, BLO = Math.log(2.9), BHI = Math.log(24.5), ALO = -7, AHI = 0;
  const xb = (b) => P0 + ((Math.log(b) - BLO) / (BHI - BLO)) * (P1 - P0);
  const ya = (a) => Q1 - ((Math.log10(Math.max(a, 1e-7)) - ALO) / (AHI - ALO)) * (Q1 - Q0);
  function drawB() {
    svg2.innerHTML = "";
    const xt = [3, 4, 5, 7, 10, 15, 20].map((b) => [b, String(b)]);
    const yt = [];
    for (let e = ALO; e <= AHI; e++) yt.push([Math.pow(10, e), e === 0 ? "1" : e === -1 ? "0.1" : `10^{${e}}`]);
    axes(svg2, P0, P1, Q0, Q1, xt, yt, xb, ya, tr("相邻耦合对的 β（几何平均）", "coupling β of the pair (geometric mean)"), tr("交换接受率", "swap acceptance"));
    D.ladders.forEach((l) => {
      if (l.L === Lsel) return;
      l.acc.forEach((a, i) => el(svg2, "circle", { cx: xb(Math.sqrt(l.betas[i] * l.betas[i + 1])), cy: ya(a), r: 2.6, fill: TEAL, "fill-opacity": 0.22 }));
    });
    const l = D.ladders.find((z) => z.L === Lsel);
    l.acc.forEach((a, i) => {
      const xm = xb(Math.sqrt(l.betas[i] * l.betas[i + 1]));
      el(svg2, "line", { x1: xm, x2: xm, y1: ya(a), y2: ya(l.plain[i]), stroke: "#cfd5dc", "stroke-width": 1 });
      el(svg2, "circle", { cx: xm, cy: ya(l.plain[i]), r: 4, fill: "#fff", stroke: CORAL, "stroke-width": 1.6 });
      const c = el(svg2, "circle", { cx: xm, cy: ya(a), r: 4.5, fill: TEAL, stroke: "#fff", "stroke-width": 1 });
      el(c, "title", {}).textContent = `β ${l.betas[i]}–${l.betas[i + 1]}: ${tr("流", "flow")} ${a.toFixed(3)}, ${tr("普通交换", "plain")} ${l.plain[i].toExponential(1)}`;
      if (Lsel === S.L && i === S.pair) el(svg2, "circle", { cx: xm, cy: ya(a), r: 8, fill: "none", stroke: INK, "stroke-width": 1 });
    });
    const mn = Math.min(...l.acc), mx = Math.max(...l.acc), pn = Math.min(...l.plain), px = Math.max(...l.plain);
    const fl = l.flow === "L16_a" ? tr("在 16×16 上训练的流", "flow trained on 16×16") : tr("在 16×16 与 18×18 上训练的流", "flow trained on 16×16 and 18×18");
    const sp = (v) => (v >= 0.01 ? v.toFixed(2) : sci(v, 0).replace(/^1\.?0?×/, "").replace(/×10\^\{(-?\d+)\}/, "×10<sup>$1</sup>").replace(/^10\^\{(-?\d+)\}/, "10<sup>$1</sup>"));
    $("flow-out2").innerHTML =
      `L = ${l.L} · R = ${l.R} · ${fl} · ` +
      `<span style="color:${TEAL}">●&nbsp;${tr("流映射（实测）", "flow map (measured)")} ${mn.toFixed(2)}–${mx.toFixed(2)}</span> · ` +
      `<span style="color:${CORAL}">○&nbsp;${tr("普通交换（精确）", "plain swap (exact)")} ${sp(pn)}–${sp(px)}</span>`;
  }

  function anim(from, to) {
    playing = true;
    $("flow-play").textContent = tr("暂停", "pause");
    const t0 = performance.now(), hold = 500, dur = 1600;
    function tick(now) {
      if (!playing) return;
      const u = Math.min(1, Math.max(0, (now - t0 - hold) / dur));
      t = from + (to - from) * u;
      drawA();
      if (u < 1) requestAnimationFrame(tick);
      else {
        playing = false;
        $("flow-play").textContent = tr("播放", "play");
      }
    }
    t = from;
    drawA();
    requestAnimationFrame(tick);
  }
  $("flow-play").addEventListener("click", () => {
    if (playing) {
      playing = false;
      $("flow-play").textContent = tr("播放", "play");
      return;
    }
    anim(0, 1);
  });
  document.querySelectorAll("#flow-mode button").forEach((b) =>
    b.addEventListener("click", () => {
      const to = +b.dataset.v;
      if (Math.abs(t - to) < 1e-9) return;
      playing = false;
      requestAnimationFrame(() => anim(t, to));
    })
  );
  B.group("flow-L", (v) => {
    Lsel = +v;
    drawB();
  });
  function render() {
    drawA();
    drawB();
    if (!playing) $("flow-play").textContent = tr("播放", "play");
  }
  onLang(render);

  const q = new URLSearchParams(location.search);
  if (q.has("flow_L")) Lsel = +q.get("flow_L");
  document.querySelectorAll("#flow-L button").forEach((b) => b.setAttribute("aria-pressed", String(+b.dataset.v === Lsel)));
  if (q.has("flow_t")) {
    t = Math.min(1, Math.max(0, +q.get("flow_t")));
    render();
    return;
  }
  render();
  const io = new IntersectionObserver(
    (es) => {
      if (es[0].isIntersecting) {
        anim(0, 1);
        io.disconnect();
      }
    },
    { threshold: 0.5 }
  );
  io.observe(svg);
})();
