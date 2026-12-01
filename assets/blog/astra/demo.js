// ASTRA blog: method loop (Fig. 2) and the animated sampling run (Fig. 3, data from demo_data.js = window.ASTRA_RUN).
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

  // ====================================================================== Fig. 2: the loop
  const NODES = [
    {
      id: "drift", x: 150, y: 40,
      t: ["漂移", "Drift"], s: ["物理项 + 学习残差", "physics term + learned residual"],
      d: [
        "漂移是 $s_\\theta=-\\nabla S_\\theta$，其中 $S_\\theta=\\beta_{\\rm eff}(t)\\,S_{\\rm W}+\\mathcal E_\\theta$。第一项是耦合被噪声降低的 Wilson 作用量，不训练。网络只学残差 $\\mathcal E_\\theta$，它是局域输出之和，规范不变，可以在任意大小的格点上求值。",
        "The drift is $s_\\theta=-\\nabla S_\\theta$ with $S_\\theta=\\beta_{\\rm eff}(t)\\,S_{\\rm W}+\\mathcal E_\\theta$. The first term is the Wilson action at a coupling lowered by the noise and is not trained. The network learns only the residual $\\mathcal E_\\theta$, a sum of local outputs, gauge invariant and defined on any lattice size.",
      ],
    },
    {
      id: "paths", x: 450, y: 40,
      t: ["输运", "Transport"], s: ["N 条路径 + 路径权重", "N paths + path weights"],
      d: [
        "$N$ 个粒子从 Haar 测度出发，沿漂移走 $T$ 步，路径时间 $t$ 从 0 到 1。每一步的路径权重比较前后两步的中间密度与转移核，终点权重给出目标 $e^{-S_\\beta}$ 下的无偏估计。",
        "$N$ particles start from the Haar measure and follow the drift for $T$ steps as the path time $t$ runs from 0 to 1. Each step multiplies the path weight by the ratio of intermediate densities and transition kernels, so the final weights give unbiased estimates under $e^{-S_\\beta}$.",
      ],
    },
    {
      id: "correct", x: 450, y: 196,
      t: ["修正", "Correction"], s: ["重采样 + HMC 移动", "resampling + HMC moves"],
      d: [
        "重要性权重 ESS 低于 $N/2$ 时做系统重采样，再用 $S_\\theta$ 做势能做几步 HMC 移动，把复制出来的组态分开。这是 resample–move SMC，结果仍然精确，学习残差的好坏只影响需要多少粒子。",
        "When the importance-weight ESS falls below $N/2$ the population is resampled systematically, and a few HMC moves with potential $S_\\theta$ separate the copies. This is resample-move SMC. The result stays exact, and the quality of the learned residual only sets how many particles are needed.",
      ],
    },
    {
      id: "buffer", x: 150, y: 196,
      t: ["回放缓冲区", "Replay buffer"], s: ["修正后的组态", "corrected configurations"],
      d: [
        "修正后的组态进入回放缓冲区。缓冲区里有哪些模式，训练就看到哪些模式，所以已经到达的模式不会在训练中丢掉。",
        "Corrected configurations enter a replay buffer. Training sees the modes present in the buffer, so a mode that the corrected configurations reach is not lost in training.",
      ],
    },
    {
      id: "regress", x: 300, y: 118,
      t: ["力回归", "Force regression"], s: ["标签 = 物理力", "label = physical force"],
      d: [
        "从缓冲区取 $X$，加噪得 $Y$，让漂移在 $Y$ 处回归 $X$ 处的物理力：$\\mathcal L=\\mathbb E\\,\\|s_\\theta(Y,t)-s_\\beta(X)\\|^2$，$s_\\beta=-\\nabla S_\\beta$。缓冲区服从目标分布时，最优解就是加噪目标的 score。标签是精确的力，不需要平衡态数据。",
        "Draw $X$ from the buffer, add noise to get $Y$, and regress the drift at $Y$ onto the physical force at $X$: $\\mathcal L=\\mathbb E\\,\\|s_\\theta(Y,t)-s_\\beta(X)\\|^2$ with $s_\\beta=-\\nabla S_\\beta$. When the buffer follows the target, the optimum is the score of the noisy target. The labels are exact forces and need no equilibrium data.",
      ],
    },
  ];
  const EDGES = [["drift", "paths"], ["paths", "correct"], ["correct", "buffer"], ["buffer", "regress"], ["regress", "drift"]];
  const SAMPLING_ON = new Set(["drift", "paths", "correct"]);
  let loopMode = "train", loopSel = "drift", loopAuto = true;
  function drawLoop() {
    const svg = $("loop-svg");
    if (!svg) return;
    svg.innerHTML = "";
    const defs = el(svg, "defs", {});
    const mk = el(defs, "marker", { id: "arr", viewBox: "0 0 10 10", refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: "auto" });
    el(mk, "path", { d: "M0,0L10,5L0,10z", fill: GRAY });
    const pos = Object.fromEntries(NODES.map((n) => [n.id, n]));
    const W = 190, H = 54;
    const on = (id) => loopMode === "train" || SAMPLING_ON.has(id);
    const paths = [];
    EDGES.forEach(([a, b]) => {
      const A = pos[a], B = pos[b];
      let d;
      if (a === "drift" && b === "paths") d = `M${A.x + W / 2},${A.y}L${B.x - W / 2 - 4},${B.y}`;
      else if (a === "paths") d = `M${A.x},${A.y + H / 2}L${B.x},${B.y - H / 2 - 4}`;
      else if (a === "correct") d = `M${A.x - W / 2},${A.y}L${B.x + W / 2 + 4},${B.y}`;
      else if (a === "buffer") d = `M${A.x + 40},${A.y - H / 2}L${B.x - 50},${B.y + H / 2 + 5}`;
      else d = `M${A.x - 50},${A.y - H / 2}L${B.x + 40},${B.y + H / 2 + 5}`;
      const active = on(a) && on(b);
      const p = el(svg, "path", { d, fill: "none", stroke: active ? GRAY : "#e3e6ea", "stroke-width": 1.6, "marker-end": "url(#arr)", "stroke-dasharray": active ? "" : "4 4" });
      if (active) paths.push(p);
    });
    if (loopMode === "sample") {
      el(svg, "path", { d: `M${pos.correct.x + W / 2},${pos.correct.y}L560,${pos.correct.y}`, stroke: TEAL, "stroke-width": 1.6, fill: "none", "marker-end": "url(#arr)" });
      el(svg, "text", { x: 562, y: pos.correct.y - 8, "text-anchor": "end", fill: TEAL, "font-size": 12 }, tr("观测量估计", "estimates"));
    }
    NODES.forEach((n) => {
      const g = el(svg, "g", { class: "loop-node", style: "cursor:pointer" });
      const act = on(n.id), sel = n.id === loopSel;
      el(g, "rect", { x: n.x - W / 2, y: n.y - H / 2, width: W, height: H, rx: 9, fill: sel ? TEAL : act ? "#f2f6f5" : "#f7f8f9", stroke: act ? TEAL : "#d6dadf", "stroke-width": sel ? 0 : 1.3 });
      el(g, "text", { x: n.x, y: n.y - 4, "text-anchor": "middle", "font-size": 14, "font-weight": 700, fill: sel ? "#fff" : act ? INK : "#b3b9c1" }, tr(n.t[0], n.t[1]));
      el(g, "text", { x: n.x, y: n.y + 15, "text-anchor": "middle", "font-size": 11.5, fill: sel ? "#e8f4f1" : act ? "#4a5361" : "#c2c7ce" }, tr(n.s[0], n.s[1]));
      g.addEventListener("click", () => {
        loopAuto = false;
        loopSel = n.id;
        drawLoop();
      });
    });
    // particles travelling along the active edges
    paths.forEach((p, i) => {
      const c = el(svg, "circle", { r: 4, fill: CORAL, visibility: "hidden" });
      const b = `${(i * 0.48).toFixed(2)}s`;
      el(c, "set", { attributeName: "visibility", to: "visible", begin: b });
      el(c, "animateMotion", { dur: "2.4s", repeatCount: "indefinite", begin: b, path: p.getAttribute("d") });
    });
    const n = pos[loopSel];
    const box = $("loop-desc");
    box.innerHTML = `<b>${tr(n.t[0], n.t[1])}</b>　${tr(n.d[0], n.d[1])}`;
    if (loopMode === "sample" && !SAMPLING_ON.has(loopSel))
      box.innerHTML += `<br><i>${tr("采样运行中模型固定，这一步不执行。", "In a sampling run the model is frozen and this step is skipped.")}</i>`;
    if (window.renderMathInElement)
      renderMathInElement(box, { delimiters: [{ left: "$", right: "$", display: false }], throwOnError: false });
    drawLoopPanel(loopSel);
  }

  // real data behind each box of Fig. 2
  const PANEL_NOTE = {
    drift: ["实际运行：同一点（$L=16$，$\\beta=24$）的两次采样运行，刻度是重要性权重 ESS 跌破 $N/2$ 触发的重采样。漂移越准，权重退化越晚。",
            "Actual runs: two sampling runs at one point ($L=16$, $\\beta=24$); ticks are resampling steps, triggered when the importance-weight ESS falls below $N/2$. A better drift delays weight degeneracy."],
    paths: ["实际运行：图 3 那次运行中各 $|Q|$ 的粒子比例随路径时间的变化，右端的黑点是精确值。",
            "Actual run: fraction of particles in each $|Q|$ along the path time in the run of Fig. 3, with exact values as black dots on the right."],
    correct: ["实际运行：图 3 那次运行的 8 次重采样。柱是重采样后 HMC 移动改变了拓扑荷的粒子比例，线是存活的初始祖先数。",
              "Actual run: the 8 resampling steps of the run in Fig. 3. Bars show the fraction of particles whose charge the HMC moves changed after resampling, the line the surviving initial ancestors."],
    buffer: ["实际训练：双势阱上从头训练的 5 个模型，回放缓冲区中右阱的比例随训练轮次的变化，虚线为精确值。",
             "Actual training: right-well share in the replay buffer of the five double-well models trained from scratch, against training round, with the exact value dashed."],
    regress: ["实际训练：本文所有 $U(1)$ 结果所用的 $L=8$ 模型。灰线是每轮的力回归损失（黑线为 15 轮滑动平均），青绿线是 $\\beta=6$ 上生成组态的重要性权重 ESS。",
              "Actual training: the $L=8$ model behind all $U(1)$ results. Grey is the force-regression loss per round (black: 15-round running mean), teal the importance-weight ESS of generated configurations at $\\beta=6$."],
  };
  function drawLoopPanel(id) {
    const svg = $("loop-panel");
    if (!svg) return;
    svg.innerHTML = "";
    const X0 = 60, X1 = 580, Y0 = 14, Y1 = 150;
    if (id === "drift") {
      const P = window.ASTRA_PAIR, xs = (t) => X0 + t * (X1 - X0);
      axes(svg, X0, X1, Y0, Y1, [0, 0.25, 0.5, 0.75, 1].map((v) => [v, String(v)]), [], xs, null, tr("路径时间 t", "path time t"), "");
      [["astra", "ASTRA", TEAL, 50], ["untrained", tr("未训练 ASTRA", "untrained ASTRA"), "#e0a03a", 105]].forEach(([k, lab, col, y]) => {
        el(svg, "line", { x1: X0, x2: X1, y1: y, y2: y, stroke: "#eceef1" });
        P[k].rs.forEach((st) => el(svg, "line", { x1: xs(st / 4096), x2: xs(st / 4096), y1: y - 12, y2: y + 12, stroke: col, "stroke-width": 2 }));
        el(svg, "text", { x: X0 + 4, y: y - 16, "font-size": 11.5, "font-weight": 700, fill: col }, `${lab}: ${P[k].rs.length} ${tr("次重采样，首次", "resamplings, first at")} t = ${(P[k].rs[0] / 4096).toFixed(2)}`);
      });
    } else if (id === "paths") {
      const Rn = window.ASTRA_RUN, Q = b64(Rn.q, Int8Array), F = Rn.t.length, N = Rn.N;
      const xs = (t) => X0 + t * (X1 - X0 - 30), ys = (f) => Y1 - f * (Y1 - Y0);
      const bins = [[0, 0], [1, 1], [2, 2], [3, 5], [6, 99]], acc = new Array(F).fill(0);
      axes(svg, X0, X1, Y0, Y1, [0, 0.5, 1].map((v) => [v, String(v)]), [0, 0.5, 1].map((v) => [v, String(v)]), xs, ys, tr("路径时间 t", "path time t"), tr("粒子比例", "fraction"));
      bins.forEach(([lo, hi]) => {
        const top = [], bot = [];
        for (let f = 0; f < F; f++) {
          let c = 0;
          for (let i = 0; i < N; i++) {
            const a = Math.abs(Q[f * N + i]);
            if (a >= lo && a <= hi) c++;
          }
          bot.push([xs(Rn.t[f]), ys(acc[f])]);
          acc[f] += c / N;
          top.push([xs(Rn.t[f]), ys(acc[f])]);
        }
        const d = "M" + top.map((p) => p[0].toFixed(1) + "," + p[1].toFixed(1)).join("L") + "L" + bot.reverse().map((p) => p[0].toFixed(1) + "," + p[1].toFixed(1)).join("L") + "Z";
        el(svg, "path", { d, fill: QCOL(lo), opacity: 0.9 });
      });
      let cum = 0;
      [[0], [1, -1], [2, -2]].forEach((qs) => {
        cum += qs.reduce((a, q) => a + (Rn.exact[q] || 0), 0);
        el(svg, "circle", { cx: X1 - 12, cy: ys(cum), r: 3.5, fill: INK });
      });
      [["|Q|=0", 0.25], ["1", 0.82], ["≥2", 0.96]].forEach(([t, y]) => el(svg, "text", { x: X0 + 6, y: ys(y) + 4, "font-size": 10.5, fill: "#fff" }, t));
    } else if (id === "correct") {
      const E = window.ASTRA_LOOPDATA.events, n = E.length;
      const xs = (i) => X0 + ((i + 0.5) / n) * (X1 - X0), ys = (f) => Y1 - f * (Y1 - Y0), ya = (a) => Y1 - (a / 1024) * (Y1 - Y0);
      axes(svg, X0, X1, Y0, Y1, E.map((e, i) => [i, "t = " + e.t.toFixed(2)]), [0, 0.5, 1].map((v) => [v, (100 * v).toFixed(0) + "%"]), xs, ys, "", tr("Q 被改变", "Q changed"));
      el(svg, "text", { x: X1, y: Y0 - 2, "text-anchor": "end", "font-size": 11.5, fill: TEAL }, tr("● 存活的初始祖先（共 1024）", "● surviving initial ancestors (of 1024)"));
      E.forEach((e, i) => {
        el(svg, "rect", { x: xs(i) - 18, width: 36, y: ys(e.q_changed), height: Y1 - ys(e.q_changed), fill: CORAL, opacity: 0.8 });
        const big = e.q_changed > 0.12;
        el(svg, "text", { x: xs(i), y: big ? Y1 - 6 : ys(e.q_changed) - 4, "text-anchor": "middle", "font-size": 11, "font-weight": 600, fill: big ? "#fff" : CORAL }, (100 * e.q_changed).toFixed(0) + "%");
      });
      let d = "";
      E.forEach((e, i) => (d += (i ? "L" : "M") + xs(i) + "," + ya(e.ancestors)));
      el(svg, "path", { d, fill: "none", stroke: TEAL, "stroke-width": 2 });
      E.forEach((e, i) => {
        el(svg, "circle", { cx: xs(i), cy: ya(e.ancestors), r: 3.5, fill: TEAL });
        el(svg, "text", { x: xs(i), y: ya(e.ancestors) - 8, "text-anchor": "middle", "font-size": 11, "font-weight": 700, fill: TEAL }, String(e.ancestors));
      });
    } else if (id === "buffer") {
      const D = window.ASTRA_DW, xs = (k) => X0 + (k / (D.rounds.length - 1)) * (X1 - X0), ys = (p) => Y1 - ((p - 0.55) / 0.47) * (Y1 - Y0);
      axes(svg, X0, X1, Y0, Y1, [1, 6, 11, 16, 20].map((r) => [r, String(r)]), [0.6, 0.8, 1.0].map((v) => [v, v.toFixed(1)]), xs, ys, tr("训练轮次", "training round"), tr("缓冲区右阱比例", "buffer right-well share"));
      el(svg, "line", { x1: X0, x2: X1, y1: ys(D.P_exact), y2: ys(D.P_exact), stroke: INK, "stroke-dasharray": "5 4" });
      D.scratch.forEach((r) => {
        let d = "";
        r.forEach((v, k) => { if (v !== null) d += (d ? "L" : "M") + xs(k) + "," + ys(v); });
        el(svg, "path", { d, fill: "none", stroke: TEAL, "stroke-width": 1.5, opacity: 0.8 });
      });
    } else if (id === "regress") {
      const T = window.ASTRA_LOOPDATA.train, n = T.round.length;
      const xs = (r) => X0 + (r / (n - 1)) * (X1 - X0), yl = (l) => Y1 - ((l - 130) / 55) * (Y1 - Y0), ye = (e) => Y1 - (e / 0.22) * (Y1 - Y0);
      axes(svg, X0, X1, Y0, Y1, [0, 50, 100, 149].map((r) => [r, String(r)]), [140, 160, 180].map((v) => [v, String(v)]), xs, yl, tr("训练轮次", "training round"), tr("损失", "loss"));
      let d = "";
      T.loss.forEach((l, i) => (d += (i ? "L" : "M") + xs(i).toFixed(1) + "," + yl(l).toFixed(1)));
      el(svg, "path", { d, fill: "none", stroke: "#c9ced5", "stroke-width": 1 });
      d = "";
      T.loss.forEach((l, i) => {
        const w = T.loss.slice(Math.max(0, i - 7), i + 8), m = w.reduce((a, b) => a + b, 0) / w.length;
        d += (i ? "L" : "M") + xs(i).toFixed(1) + "," + yl(m).toFixed(1);
      });
      el(svg, "path", { d, fill: "none", stroke: INK, "stroke-width": 1.8 });
      const e6 = T.ess["6.0"];
      d = "";
      e6.forEach((e, i) => (d += (i ? "L" : "M") + xs(i).toFixed(1) + "," + ye(e).toFixed(1)));
      el(svg, "path", { d, fill: "none", stroke: TEAL, "stroke-width": 1.6 });
      [0, 0.1, 0.2].forEach((v) => el(svg, "text", { x: X1 + 6, y: ye(v) + 4, "font-size": 11, fill: TEAL }, v.toFixed(1)));
      el(svg, "text", { x: X1 - 4, y: ye(0.2) - 4, "text-anchor": "end", "font-size": 10.5, fill: TEAL }, "ESS/N，β = 6");
    }
    const note = $("loop-note");
    note.innerHTML = tr(PANEL_NOTE[id][0], PANEL_NOTE[id][1]);
    if (window.renderMathInElement) renderMathInElement(note, { delimiters: [{ left: "$", right: "$", display: false }], throwOnError: false });
  }
  function initLoop() {
    if (!$("loop-svg")) return;
    document.querySelectorAll("#loop-mode button").forEach((b) =>
      b.addEventListener("click", () => {
        loopMode = b.dataset.mode;
        document.querySelectorAll("#loop-mode button").forEach((x) => x.setAttribute("aria-pressed", x === b));
        drawLoop();
      })
    );
    drawLoop();
    onLang(drawLoop);

    const ql = location.search.match(/loop=(\w+)/);
    if (ql) {
      loopAuto = false;
      loopSel = ql[1];
      drawLoop();
    }
  }

  // ====================================================================== Fig. 2 (bottom): real configurations along one run
  function initParticles() {
    const P = window.ASTRA_PARTICLES, svg = $("part-svg");
    if (!P || !svg) return;
    const F = P.frames, K = P.K, L = P.L;
    const TS = 62, GAP = 9, X0 = 16, TY = 70, COLS = 8;
    const tileX = (i) => X0 + (i % COLS) * (TS + GAP), tileY = (i) => TY + Math.floor(i / COLS) * (TS + 44);
    // cyclic colour for theta_P: 0 white, +pi red, -pi blue
    const rgb = (u) => {
      const th = (u / 255) * 2 - 1, a = Math.pow(Math.abs(th), 0.6);
      const c = th >= 0 ? [178, 34, 52] : [33, 90, 170];
      return c.map((v) => Math.round(255 + (v - 255) * a));
    };
    const imgs = F.map((f) => {
      const bytes = b64(f.p, Uint8Array), out = [];
      for (let i = 0; i < K; i++) {
        const cv = document.createElement("canvas");
        cv.width = cv.height = L;
        const ctx = cv.getContext("2d"), im = ctx.createImageData(L, L);
        for (let k = 0; k < L * L; k++) {
          const [r, g, b] = rgb(bytes[i * L * L + k]);
          im.data.set([r, g, b, 255], 4 * k);
        }
        ctx.putImageData(im, 0, 0);
        out.push(cv.toDataURL());
      }
      return out;
    });
    const xs = (t) => 40 + t * 520;
    let fi = 0, timer = null;
    const slider = $("part-slider");
    slider.max = F.length - 1;
    function dropped(i) {
      // slots shown in a 'before' frame that the next resampling does not copy
      const nx = F[i + 1];
      if (!nx || nx.kind !== "copied") return new Set();
      const keep = new Set(nx.src), hi = Math.max(...nx.src), s = new Set();
      for (let k = 0; k < K; k++) if (!keep.has(k) && k <= hi) s.add(k);
      return s;
    }
    function draw() {
      const f = F[fi];
      svg.innerHTML = "";
      // time bar
      el(svg, "line", { x1: xs(0), x2: xs(1), y1: 30, y2: 30, stroke: "#c9ced5", "stroke-width": 2 });
      P.rs.forEach((s) => el(svg, "line", { x1: xs(s / P.T), x2: xs(s / P.T), y1: 22, y2: 38, stroke: CORAL, "stroke-width": 2 }));
      [0, 0.25, 0.5, 0.75, 1].forEach((t) => el(svg, "text", { x: xs(t), y: 52, "text-anchor": "middle", "font-size": 11, fill: GRAY }, String(t)));
      el(svg, "text", { x: xs(0) - 8, y: 34, "text-anchor": "end", "font-size": 11.5, fill: GRAY }, "t");
      el(svg, "text", { x: xs(1), y: 14, "text-anchor": "end", "font-size": 11, fill: CORAL }, tr("| 重采样", "| resampling"));
      el(svg, "circle", { cx: xs(f.t), cy: 30, r: 6, fill: TEAL });
      const drop = f.kind === "before" ? dropped(fi) : new Set();
      const srcCount = {};
      if (f.src) f.src.forEach((s) => (srcCount[s] = (srcCount[s] || 0) + 1));
      for (let i = 0; i < K; i++) {
        const x = tileX(i), y = tileY(i);
        const im = el(svg, "image", { x, y, width: TS, height: TS, href: imgs[fi][i], preserveAspectRatio: "none", style: "image-rendering:pixelated" });
        const dup = f.src && srcCount[f.src[i]] > 1;
        el(svg, "rect", { x, y, width: TS, height: TS, fill: "none", stroke: dup ? TEAL : "#c9ced5", "stroke-width": dup ? 2.5 : 1 });
        if (drop.has(i)) {
          im.setAttribute("opacity", 0.35);
          el(svg, "path", { d: `M${x + 8},${y + 8}L${x + TS - 8},${y + TS - 8}M${x + TS - 8},${y + 8}L${x + 8},${y + TS - 8}`, stroke: "#555", "stroke-width": 2 });
        }
        el(svg, "text", { x: x + 2, y: y + TS + 14, "font-size": 11.5, "font-weight": 600, fill: INK }, "Q = " + f.q[i]);
        if (f.kind === "copied" || f.kind === "moved")
          el(svg, "text", { x: x + 2, y: y + TS + 28, "font-size": 10.5, fill: dup ? TEAL : GRAY }, tr("来自 #", "from #") + f.src[i]);
        else {
          const wv = Math.min(f.w[i], 4);
          el(svg, "rect", { x, y: y + TS + 20, width: TS, height: 5, fill: "#eceef1" });
          el(svg, "rect", { x, y: y + TS + 20, width: (TS * wv) / 4, height: 5, fill: f.w[i] > 1 ? TEAL : "#e0a03a" });
        }
      }
      // colour key
      const ky = tileY(K - 1) + TS + 34;
      for (let k = 0; k < 64; k++) {
        const [r, g, b] = rgb(Math.round((k / 63) * 255));
        el(svg, "rect", { x: 400 + k * 2.5, y: ky, width: 2.6, height: 8, fill: `rgb(${r},${g},${b})` });
      }
      [["−π", 400], ["0", 480], ["π", 560]].forEach(([s, x]) => el(svg, "text", { x, y: ky + 21, "text-anchor": "middle", "font-size": 11, fill: GRAY }, s));
      el(svg, "text", { x: 392, y: ky + 8, "text-anchor": "end", "font-size": 11.5, fill: INK }, tr("小方格角 θ_{P}", "plaquette angle θ_{P}"));
      el(svg, "text", { x: X0, y: ky + 8, "font-size": 11, fill: GRAY }, tr("条：权重 w/⟨w⟩（满格 = 4）", "bar: weight w/⟨w⟩ (full = 4)"));
      const tt = "t = " + f.t.toFixed(2);
      const D = {
        snap: tr(`${tt}：漂移推动粒子，权重沿路径累积。`, `${tt}: the drift moves the particles and the weights accumulate along the path.`),
        before: tr(`${tt} 重采样前：ESS 降到 N/2 以下，权重不均。打叉的粒子将被丢弃。`, `${tt} before resampling: the ESS fell below N/2 and the weights are uneven. Crossed particles will be dropped.`),
        copied: tr(`${tt} 重采样：高权重的粒子被复制（绿框为同一来源的复制品，“来自 #” 为来源），权重重置为相等。`, `${tt} resampling: heavy particles are copied (green frames share a source, “from #” gives it), weights reset to equal.`),
        moved: tr(`${tt} HMC 移动后：复制品被分开，拓扑荷也随之改变。`, `${tt} after the HMC moves: the copies have separated, and their charges have changed.`),
        final: tr(`t = 1：到达目标分布 β = 24。小方格角很小，各粒子停在不同的拓扑扇区。`, `t = 1: the target at β = 24. Plaquette angles are small and the particles sit in different topological sectors.`),
      };
      $("part-desc").textContent = D[f.kind];
      slider.value = fi;
    }
    const stop = () => { clearInterval(timer); timer = null; $("part-play").textContent = tr("播放", "play"); };
    function play() {
      if (timer) return stop();
      if (fi >= F.length - 1) fi = 0;
      draw();
      $("part-play").textContent = tr("暂停", "pause");
      timer = setInterval(() => { if (fi >= F.length - 1) return stop(); fi++; draw(); }, 1300);
    }
    $("part-play").addEventListener("click", play);
    slider.addEventListener("input", () => { stop(); fi = +slider.value; draw(); });
    const qf = location.search.match(/part=(\d+)/);
    fi = qf ? Math.min(+qf[1], F.length - 1) : 0;
    draw();
    onLang(() => { draw(); if (!timer) $("part-play").textContent = tr("播放", "play"); });
    if (!qf) {
      const io = new IntersectionObserver((es) => {
        if (es[0].isIntersecting) { io.disconnect(); play(); }
      }, { threshold: 0.6 });
      io.observe(svg);
    }
  }

  // ====================================================================== Fig. 3: one sampling run
  const R = window.ASTRA_RUN;
  function b64(s, Ctor) {
    const bin = atob(s), u = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    return new Ctor(u.buffer);
  }
  const QCOL = (q) => {
    const a = Math.abs(q);
    return a === 0 ? TEAL : a === 1 ? "#e3a13d" : a === 2 ? "#d9644a" : a <= 5 ? "#a8432f" : "#4a2a22";
  };
  function ancColor(a) {
    const h = (a * 137.508) % 360;
    return `hsl(${h.toFixed(0)},${55 + (a % 3) * 12}%,${42 + (a % 5) * 6}%)`;
  }
  function initRun() {
    if (!R || !$("run-grid")) return;
    const N = R.N, F = R.t.length, side = Math.round(Math.sqrt(N));
    const Q = b64(R.q, Int8Array), ANC = b64(R.anc, Int16Array);
    const beff = (t) => R.beta / (1 + 4 * R.beta * Math.pow(2 * (1 - t), 2));
    const cv = $("run-grid"), ctx = cv.getContext("2d");
    const cell = cv.width / side;
    let f = 0, playing = false, mode = "q", last = 0, flash = 0;
    const slider = $("run-frame");
    slider.max = F - 1;
    const rsFrames = R.rs.map((s) => R.step.findIndex((x) => x > s));

    // static parts of the side plots
    const bsvg = $("run-beta"), hsvg = $("run-hist");
    const BX0 = 46, BX1 = 300, BY0 = 12, BY1 = 92;
    const bx = (t) => BX0 + t * (BX1 - BX0), by = (b) => BY1 - ((Math.log10(b) + 1.5) / (Math.log10(30) + 1.5)) * (BY1 - BY0);
    let bmark, bline;
    function drawBetaStatic() {
      bsvg.innerHTML = "";
      el(bsvg, "line", { x1: BX0, x2: BX1, y1: BY1, y2: BY1, stroke: INK, "stroke-width": 0.8 });
      el(bsvg, "line", { x1: BX0, x2: BX0, y1: BY0, y2: BY1, stroke: INK, "stroke-width": 0.8 });
      [0.1, 1, 10].forEach((v) => {
        el(bsvg, "line", { x1: BX0, x2: BX1, y1: by(v), y2: by(v), stroke: "#eceef1" });
        el(bsvg, "text", { x: BX0 - 5, y: by(v) + 4, "text-anchor": "end", "font-size": 11, fill: GRAY }, String(v));
      });
      [0, 0.5, 1].forEach((v) => el(bsvg, "text", { x: bx(v), y: BY1 + 14, "text-anchor": "middle", "font-size": 11, fill: GRAY }, String(v)));
      R.rs.forEach((s) => el(bsvg, "line", { x1: bx(s / R.T), x2: bx(s / R.T), y1: BY0, y2: BY0 + 6, stroke: GRAY, "stroke-width": 1 }));
      let d = "";
      for (let i = 0; i <= 100; i++) d += (i ? "L" : "M") + bx(i / 100).toFixed(1) + "," + by(beff(i / 100)).toFixed(1);
      el(bsvg, "path", { d, fill: "none", stroke: TEAL, "stroke-width": 2 });
      el(bsvg, "text", { x: BX0 + 6, y: BY0 + 10, "font-size": 11, fill: TEAL }, "β_{eff}(t)");
      el(bsvg, "text", { x: BX1, y: BY1 + 26, "text-anchor": "end", "font-size": 10.5, fill: INK }, tr("路径时间 t", "path time t"));
      el(bsvg, "text", { x: BX0, y: BY1 + 26, "text-anchor": "start", "font-size": 10.5, fill: GRAY }, tr("顶部刻度 = 重采样", "top ticks = resampling"));
      bline = el(bsvg, "line", { y1: BY0, y2: BY1, stroke: CORAL, "stroke-width": 1, "stroke-dasharray": "3 3" });
      bmark = el(bsvg, "circle", { r: 4.5, fill: CORAL, stroke: "#fff", "stroke-width": 1.2 });
    }
    const QS = [-6, -5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6];
    const HX0 = 46, HX1 = 300, HY0 = 14, HY1 = 150;
    const hx = (q) => HX0 + ((q + 6.5) / 13) * (HX1 - HX0), hy = (p) => HY1 - p * (HY1 - HY0);
    let bars = {}, hmcMk = [];
    function drawHistStatic() {
      hsvg.innerHTML = "";
      el(hsvg, "line", { x1: HX0, x2: HX1, y1: HY1, y2: HY1, stroke: INK, "stroke-width": 0.8 });
      el(hsvg, "line", { x1: HX0, x2: HX0, y1: HY0, y2: HY1, stroke: INK, "stroke-width": 0.8 });
      [0, 0.5, 1].forEach((v) => {
        el(hsvg, "line", { x1: HX0, x2: HX1, y1: hy(v), y2: hy(v), stroke: "#eceef1" });
        el(hsvg, "text", { x: HX0 - 5, y: hy(v) + 4, "text-anchor": "end", "font-size": 11, fill: GRAY }, String(v));
      });
      QS.forEach((q) => {
        if (q % 2 === 0) el(hsvg, "text", { x: hx(q), y: HY1 + 14, "text-anchor": "middle", "font-size": 11, fill: GRAY }, String(q));
        bars[q] = el(hsvg, "rect", { x: hx(q) - 7, width: 14, y: HY1, height: 0, fill: QCOL(q), opacity: 0.85 });
      });
      Object.entries(R.exact).forEach(([q, p]) => {
        const x = hx(+q);
        el(hsvg, "line", { x1: x - 9, x2: x + 9, y1: hy(p), y2: hy(p), stroke: INK, "stroke-width": 2 });
      });
      hmcMk = [];
      const cnt = {};
      R.hmc_q.forEach((q) => (cnt[q] = (cnt[q] || 0) + 1));
      Object.entries(cnt).forEach(([q, c]) => hmcMk.push(el(hsvg, "rect", { x: hx(+q) - 4, y: hy(c / 6) - 4, width: 8, height: 8, fill: "#fff", stroke: CORAL, "stroke-width": 1.6, opacity: 0 })));
      el(hsvg, "text", { x: HX1, y: HY1 + 28, "text-anchor": "end", "font-size": 10.5, fill: INK }, tr("拓扑荷 Q", "topological charge Q"));
      el(hsvg, "text", { x: HX0 + 4, y: HY0 + 4, "font-size": 11, fill: INK }, tr("— 精确值", "— exact"));
      el(hsvg, "text", { x: HX0 + 4, y: HY0 + 17, "font-size": 11, fill: CORAL }, tr("□ 6 条参考 HMC 链（终点）", "□ 6 reference HMC chains (end)"));
    }
    // two particles' plaquette angles at the tile times
    const tcv = [$("run-tile0"), $("run-tile1")];
    function drawTiles(t) {
      let k = 0;
      R.tile_t.forEach((tt, i) => {
        if (tt <= t + 1e-9) k = i;
      });
      tcv.forEach((c, p) => {
        const g = c.getContext("2d"), L = R.L, s = c.width / L, m = R.tiles[p][k];
        for (let i = 0; i < L; i++)
          for (let j = 0; j < L; j++) {
            const v = Math.max(-1, Math.min(1, m[i][j] / Math.PI));
            const r = v > 0 ? 255 : Math.round(255 * (1 + v)), b = v < 0 ? 255 : Math.round(255 * (1 - v)), gg = Math.round(255 * (1 - Math.abs(v)));
            g.fillStyle = `rgb(${Math.round(r * 0.85 + 20)},${Math.round(gg * 0.85 + 20)},${Math.round(b * 0.85 + 20)})`;
            g.fillRect(j * s, i * s, s, s);
          }
        $("run-tq" + p).textContent = `Q = ${R.tile_q[p][k] > 0 ? "+" : ""}${R.tile_q[p][k]}  (t = ${R.tile_t[k].toFixed(2)})`;
      });
    }
    function render() {
      const off = f * N, e = R.epoch[f], aoff = e * N;
      for (let i = 0; i < N; i++) {
        ctx.fillStyle = mode === "q" ? QCOL(Q[off + i]) : ancColor(ANC[aoff + i]);
        ctx.fillRect((i % side) * cell, Math.floor(i / side) * cell, cell - 1, cell - 1);
      }
      if (flash > 0) {
        ctx.strokeStyle = `rgba(217,100,74,${flash})`;
        ctx.lineWidth = 6;
        ctx.strokeRect(3, 3, cv.width - 6, cv.height - 6);
      }
      const t = R.t[f];
      bmark.setAttribute("cx", bx(t));
      bmark.setAttribute("cy", by(beff(t)));
      bline.setAttribute("x1", bx(t));
      bline.setAttribute("x2", bx(t));
      const end = f === F - 1;
      const cnt = {};
      for (let i = 0; i < N; i++) {
        const q = Math.max(-6, Math.min(6, Q[off + i]));
        cnt[q] = (cnt[q] || 0) + 1;
      }
      QS.forEach((q) => {
        const p = end ? R.pq_final[q] || 0 : (cnt[q] || 0) / N;
        bars[q].setAttribute("y", hy(p));
        bars[q].setAttribute("height", HY1 - hy(p));
      });
      hmcMk.forEach((m) => m.setAttribute("opacity", end ? 1 : 0.35));
      slider.value = f;
      $("run-out").innerHTML =
        `t = ${t.toFixed(3)} · β<sub>eff</sub> = ${beff(t).toFixed(2)} · ` +
        tr(`重采样 ${e}/${R.rs.length} 次 · 存活祖先 ${R.alive[f]}`, `resamplings ${e}/${R.rs.length} · surviving ancestors ${R.alive[f]}`) +
        (end ? tr(" · 终点按路径权重加权", " · final, weighted by path weights") : "");
      drawTiles(t);
    }
    function tick(ts) {
      if (!playing) return;
      const speed = +$("run-speed").value;
      if (ts - last > 1000 / speed) {
        last = ts;
        if (f < F - 1) {
          f++;
          if (rsFrames.includes(f)) flash = 1;
        } else {
          playing = false;
          $("run-play").textContent = tr("重放", "replay");
        }
      }
      flash = Math.max(0, flash - 0.06);
      render();
      requestAnimationFrame(tick);
    }
    function setPlayLabel() {
      $("run-play").textContent = playing ? tr("暂停", "pause") : f === F - 1 ? tr("重放", "replay") : tr("播放", "play");
    }
    $("run-play").addEventListener("click", () => {
      if (!playing && f === F - 1) f = 0;
      playing = !playing;
      setPlayLabel();
      if (playing) requestAnimationFrame(tick);
    });
    slider.addEventListener("input", () => {
      f = +slider.value;
      playing = false;
      setPlayLabel();
      render();
    });
    $("run-color").addEventListener("change", (ev) => {
      mode = ev.target.value;
      document.querySelector(".run-legend").style.visibility = mode === "q" ? "visible" : "hidden";
      render();
    });
    document.querySelectorAll("[data-jump]").forEach((b) =>
      b.addEventListener("click", () => {
        const tt = +b.dataset.jump;
        f = R.t.findIndex((x) => x >= tt - 1e-9);
        if (f < 0) f = F - 1;
        playing = false;
        setPlayLabel();
        render();
      })
    );
    function full() {
      drawBetaStatic();
      drawHistStatic();
      setPlayLabel();
      render();
    }
    full();
    onLang(full);
    const qt = location.search.match(/run_t=([\d.]+)/);
    if (qt) {
      f = R.t.findIndex((x) => x >= +qt[1] - 1e-9);
      if (f < 0) f = F - 1;
      if (/run_anc/.test(location.search)) { mode = "anc"; $("run-color").value = "anc"; }
      render();
      return;
    }
    // start playing when the figure scrolls into view (once)
    const io = new IntersectionObserver((es) => {
      if (es[0].isIntersecting && !playing && f === 0) {
        playing = true;
        setPlayLabel();
        requestAnimationFrame(tick);
        io.disconnect();
      }
    }, { threshold: 0.5 });
    io.observe(cv);
  }


  // ====================================================================== Fig. 8: double-well replay buffer per round
  function initDW() {
    const D = window.ASTRA_DW;
    if (!D || !$("dw2-svg")) return;
    const svg = $("dw2-svg"), slider = $("dw2-round");
    const ROWS = [
      ["scratch", ["从头训练", "from scratch"], TEAL],
      ["lost", ["丢了左阱，只用训练算法", "lost left well, training algorithm only"], CORAL],
      ["recovered", ["丢了左阱，10% 高斯路径", "lost left well, 10% Gaussian paths"], TEAL],
    ];
    slider.max = D.rounds.length - 1;
    let k = 0, playing = false, last = 0;
    const X0 = 20, X1 = 300, RH = 114, PX0 = 360, PX1 = 580;
    const xs = (x) => X0 + ((x + 4.5) / 9) * (X1 - X0);
    const pmax = Math.max(...D.p);
    const px = (P) => PX0 + ((P - 0.75) / 0.27) * (PX1 - PX0);
    let dyn = [];
    function stat() {
      svg.innerHTML = "";
      dyn = [];
      ROWS.forEach(([key, lab], r) => {
        const y0 = 14 + r * RH, yb = y0 + 66;
        el(svg, "text", { x: X0, y: y0 + 2, "font-size": 12, "font-weight": 700, fill: INK }, tr(lab[0], lab[1]));
        let d = "";
        D.x.forEach((x, i) => (d += (i ? "L" : "M") + xs(x).toFixed(1) + "," + (yb - (D.p[i] / pmax) * 52).toFixed(1)));
        const fl = el(svg, "path", { d: "", fill: ROWS[r][2], opacity: 0.55 });
        el(svg, "path", { d, fill: "none", stroke: GRAY, "stroke-width": 1.2, "stroke-dasharray": "3 2" });
        el(svg, "line", { x1: X0, x2: X1, y1: yb, y2: yb, stroke: INK, "stroke-width": 0.8 });
        const tl = el(svg, "text", { x: xs(-2.6), y: yb + 14, "text-anchor": "middle", "font-size": 11, fill: INK }, "");
        const tr_ = el(svg, "text", { x: xs(2.3), y: yb + 14, "text-anchor": "middle", "font-size": 11, fill: INK }, "");
        // P_R axis
        el(svg, "line", { x1: PX0, x2: PX1, y1: yb, y2: yb, stroke: INK, "stroke-width": 0.8 });
        [0.8, 0.9, 1.0].forEach((v) => el(svg, "text", { x: px(v), y: yb + 14, "text-anchor": "middle", "font-size": 11, fill: GRAY }, v.toFixed(1)));
        el(svg, "line", { x1: px(D.P_exact), x2: px(D.P_exact), y1: yb - 50, y2: yb, stroke: INK, "stroke-width": 1, "stroke-dasharray": "4 3" });
        const dots = [0, 1, 2, 3, 4].map((s) => el(svg, "circle", { r: 5, cy: yb - 12 - s * 8, cx: px(0.75), fill: ROWS[r][2], stroke: "#fff", "stroke-width": 1 }));
        dyn.push({ key, fl, tl, tr_, dots, yb });
      });
      el(svg, "text", { x: px(D.P_exact), y: 10, "text-anchor": "middle", "font-size": 11, fill: INK }, tr("精确 P_{R}", "exact P_{R}"));
      el(svg, "text", { x: (PX0 + PX1) / 2, y: 3 * RH + 22, "text-anchor": "middle", "font-size": 11, fill: INK }, tr("缓冲区中右阱比例，5 个模型", "right-well fraction in the buffer, 5 models"));
    }
    function render() {
      const PE = D.P_exact;
      dyn.forEach((o) => {
        const vals = D[o.key].map((a) => a[k]);
        const ok = vals.filter((v) => v !== null);
        if (!ok.length) {
          o.fl.setAttribute("d", "");
          o.tl.textContent = o.tr_.textContent = "";
          o.dots.forEach((c) => c.setAttribute("opacity", 0));
          return;
        }
        const P = ok.reduce((a, b) => a + b, 0) / ok.length;
        const sL = (1 - P) / (1 - PE), sR = P / PE;
        let d = `M${xs(D.x[0]).toFixed(1)},${o.yb}`;
        D.x.forEach((x, i) => (d += "L" + xs(x).toFixed(1) + "," + (o.yb - ((D.p[i] * (x > 0 ? sR : sL)) / pmax) * 52).toFixed(1)));
        d += `L${xs(D.x[D.x.length - 1]).toFixed(1)},${o.yb}Z`;
        o.fl.setAttribute("d", d);
        o.tl.textContent = tr("左阱 ", "left ") + (100 * (1 - P)).toFixed(0) + "%";
        o.tr_.textContent = tr("右阱 ", "right ") + (100 * P).toFixed(0) + "%";
        vals.forEach((v, s) => {
          o.dots[s].setAttribute("opacity", v === null ? 0 : 0.9);
          if (v !== null) o.dots[s].setAttribute("cx", px(Math.max(0.75, Math.min(1.02, v))));
        });
      });
      slider.value = k;
      const r = D.rounds[k];
      $("dw2-out").textContent = r < 0 ? tr("预训练之后（只用右阱组态拟合）", "after pretraining on right-well configurations") : tr(`训练轮次 ${r + 1} / 20`, `training round ${r + 1} / 20`);
    }
    function tick(ts) {
      if (!playing) return;
      if (ts - last > 450) {
        last = ts;
        if (k < D.rounds.length - 1) k++;
        else {
          playing = false;
          setLabel();
        }
        render();
      }
      requestAnimationFrame(tick);
    }
    function setLabel() {
      $("dw2-play").textContent = playing ? tr("暂停", "pause") : tr("播放", "play");
    }
    $("dw2-play").addEventListener("click", () => {
      if (!playing && k === D.rounds.length - 1) k = 0;
      playing = !playing;
      setLabel();
      if (playing) requestAnimationFrame(tick);
    });
    slider.addEventListener("input", () => {
      k = +slider.value;
      playing = false;
      setLabel();
      render();
    });
    const full = () => {
      stat();
      setLabel();
      render();
    };
    full();
    onLang(full);
    const qk = location.search.match(/dw_k=(\d+)/);
    if (qk) {
      k = Math.min(+qk[1], D.rounds.length - 1);
      render();
      return;
    }
    const io = new IntersectionObserver((es) => {
      if (es[0].isIntersecting && !playing && k === 0) {
        playing = true;
        setLabel();
        requestAnimationFrame(tick);
        io.disconnect();
      }
    }, { threshold: 0.5 });
    io.observe(svg);
  }


  // ====================================================================== Fig. 7: ASTRA vs untrained ASTRA, ancestors
  function initPair() {
    const P = window.ASTRA_PAIR;
    if (!P || !$("pair-a")) return;
    const KEYS = ["astra", "untrained"], N = 1024, side = 32, F = P.t.length;
    const ANC = {}, cv = {}, cx = {};
    KEYS.forEach((k) => {
      ANC[k] = b64(P[k].anc, Int16Array);
      cv[k] = $(k === "astra" ? "pair-a" : "pair-u");
      cx[k] = cv[k].getContext("2d");
    });
    const slider = $("pair-frame");
    slider.max = F - 1;
    let f = 0, playing = false, last = 0;
    const svg = $("pair-svg");
    const X0 = 50, X1 = 580, Y0 = 12, Y1 = 120;
    const xs = (t) => X0 + t * (X1 - X0), ys = (a) => Y1 - (Math.log10(a) / Math.log10(1024)) * (Y1 - Y0);
    let cur;
    function stat() {
      svg.innerHTML = "";
      el(svg, "line", { x1: X0, x2: X1, y1: Y1, y2: Y1, stroke: INK, "stroke-width": 0.8 });
      el(svg, "line", { x1: X0, x2: X0, y1: Y0, y2: Y1, stroke: INK, "stroke-width": 0.8 });
      [1, 10, 100, 1000].forEach((v) => {
        el(svg, "line", { x1: X0, x2: X1, y1: ys(v), y2: ys(v), stroke: "#eceef1" });
        el(svg, "text", { x: X0 - 6, y: ys(v) + 4, "text-anchor": "end", "font-size": 11, fill: GRAY }, String(v));
      });
      [0, 0.25, 0.5, 0.75, 1].forEach((v) => el(svg, "text", { x: xs(v), y: Y1 + 14, "text-anchor": "middle", "font-size": 11, fill: GRAY }, String(v)));
      el(svg, "text", { x: X1, y: Y1 + 28, "text-anchor": "end", "font-size": 10.5, fill: INK }, tr("路径时间 t", "path time t"));
      el(svg, "text", { x: X0 + 6, y: ys(3), "font-size": 10.5, fill: INK }, tr("存活的初始祖先", "surviving initial ancestors"));
      KEYS.forEach((k) => {
        const col = k === "astra" ? TEAL : "#e0a03a";
        let d = "";
        P.t.forEach((t, i) => (d += (i ? "L" : "M") + xs(t).toFixed(1) + "," + ys(P[k].alive[i]).toFixed(1)));
        el(svg, "path", { d, fill: "none", stroke: col, "stroke-width": 2 });
        P[k].rs.forEach((s) => el(svg, "line", { x1: xs(s / 4096), x2: xs(s / 4096), y1: Y1, y2: Y1 - 5, stroke: col, "stroke-width": 1 }));
      });
      cur = el(svg, "line", { y1: Y0, y2: Y1, stroke: CORAL, "stroke-width": 1, "stroke-dasharray": "3 3" });
    }
    function render() {
      KEYS.forEach((k) => {
        const e = P[k].epoch[f], off = e * N, g = cx[k], c = cv[k].width / side;
        for (let i = 0; i < N; i++) {
          g.fillStyle = ancColor(ANC[k][off + i]);
          g.fillRect((i % side) * c, Math.floor(i / side) * c, c - 1, c - 1);
        }
        $(k === "astra" ? "pair-ra" : "pair-ru").textContent = tr(`重采样 ${e} 次 · 存活祖先 ${P[k].alive[f]}`, `${e} resamplings · ${P[k].alive[f]} surviving ancestors`);
      });
      cur.setAttribute("x1", xs(P.t[f]));
      cur.setAttribute("x2", xs(P.t[f]));
      slider.value = f;
      $("pair-out").textContent = `t = ${P.t[f].toFixed(3)}`;
    }
    function setLabel() {
      $("pair-play").textContent = playing ? tr("暂停", "pause") : f === F - 1 ? tr("重放", "replay") : tr("播放", "play");
    }
    function tick(ts) {
      if (!playing) return;
      if (ts - last > 45) {
        last = ts;
        if (f < F - 1) f++;
        else {
          playing = false;
          setLabel();
        }
        render();
      }
      requestAnimationFrame(tick);
    }
    $("pair-play").addEventListener("click", () => {
      if (!playing && f === F - 1) f = 0;
      playing = !playing;
      setLabel();
      if (playing) requestAnimationFrame(tick);
    });
    slider.addEventListener("input", () => {
      f = +slider.value;
      playing = false;
      setLabel();
      render();
    });
    const full = () => {
      stat();
      setLabel();
      render();
    };
    full();
    onLang(full);
    const qp = location.search.match(/pair_t=([\d.]+)/);
    if (qp) {
      f = P.t.findIndex((x) => x >= +qp[1] - 1e-9);
      if (f < 0) f = F - 1;
      render();
      return;
    }
    const io = new IntersectionObserver((es) => {
      if (es[0].isIntersecting && !playing && f === 0) {
        playing = true;
        setLabel();
        requestAnimationFrame(tick);
        io.disconnect();
      }
    }, { threshold: 0.4 });
    io.observe(cv.astra);
  }

  // ---------------------------------------------------------------- small plotting helpers for the static-data demos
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

  // ====================================================================== Fig. 5: Wilson loops, U(1) and SU(3)
  function initLoops() {
    const W = window.ASTRA_LOOPS;
    if (!W || !$("loops-svg")) return;
    const svg = $("loops-svg");
    let sys = "u1", beta = "12", view = "ratio", L = "all";
    const X0 = 70, X1 = 560, Y0 = 16, Y1 = 250;
    function draw() {
      svg.innerHTML = "";
      $("loops-u1ctl").hidden = sys !== "u1";
      $("loops-su3ctl").hidden = sys !== "su3";
      if (sys === "u1") {
        const d = W.u1[beta];
        const xs = (R) => X0 + ((R - 0.5) / 4) * (X1 - X0);
        let ys, yt, yl;
        if (view === "ratio") {
          ys = (v) => Y1 - ((v - 0.78) / 0.26) * (Y1 - Y0);
          yt = [0.8, 0.85, 0.9, 0.95, 1.0].map((v) => [v, v.toFixed(2)]);
          yl = tr("W / W_{exact}", "W / W_{exact}");
        } else {
          ys = (v) => Y1 - ((v - 0.25) / 0.75) * (Y1 - Y0);
          yt = [0.3, 0.5, 0.7, 0.9].map((v) => [v, v.toFixed(1)]);
          yl = "⟨W r×r⟩";
        }
        axes(svg, X0, X1, Y0, Y1, [1, 2, 3, 4].map((R) => [R, `${R}×${R}`]), yt, xs, ys, tr("Wilson 圈大小（L = 32）", "loop size (L = 32)"), yl);
        if (view === "ratio") el(svg, "line", { x1: X0, x2: X1, y1: ys(1), y2: ys(1), stroke: INK, "stroke-width": 1, "stroke-dasharray": "5 4" });
        else {
          let pth = "";
          d.exact.forEach((e, i) => (pth += (i ? "L" : "M") + xs(i + 1) + "," + ys(e)));
          el(svg, "path", { d: pth, fill: "none", stroke: GRAY, "stroke-width": 1.4 });
        }
        [["astra", TEAL, "c", -0.08], ["hmc", CORAL, "sq", 0.08]].forEach(([k, col, sh, dx]) => {
          d[k].forEach(([m, se], i) => {
            const e = view === "ratio" ? d.exact[i] : 1;
            const x = xs(i + 1 + dx);
            ebar(svg, x, ys(m / e), ys((m + se) / e), ys((m - se) / e), col, sh,
              `${k === "astra" ? "ASTRA" : "HMC"} ${i + 1}×${i + 1}: ${fmt(m, se)}, exact ${d.exact[i].toFixed(4)}`);
          });
        });
        el(svg, "circle", { cx: X0 + 20, cy: Y1 - 40, r: 5, fill: TEAL });
        el(svg, "text", { x: X0 + 32, y: Y1 - 36, "font-size": 11, fill: INK }, `ASTRA (${d.runs} ${tr("次运行", "runs")})`);
        el(svg, "rect", { x: X0 + 15, y: Y1 - 25, width: 10, height: 10, fill: "#fff", stroke: CORAL, "stroke-width": 1.8 });
        el(svg, "text", { x: X0 + 32, y: Y1 - 16, "font-size": 11, fill: INK }, tr("参考 HMC（64 条热启动链）", "reference HMC (64 hot-start chains)"));
        const r4a = d.astra[3][0] / d.exact[3], r4h = d.hmc[3][0] / d.exact[3];
        $("loops-out").textContent = `β = ${beta} · 4×4: ASTRA / exact = ${r4a.toFixed(3)}, HMC / exact = ${r4h.toFixed(3)}`;
      } else {
        const rows = W.su3.filter((r) => String(r.beta) === beta && (L === "all" || String(r.L) === L));
        const xs = (A) => X0 + (A / 17) * (X1 - X0), ys = (z) => Y1 - ((z + 3.5) / 7) * (Y1 - Y0);
        el(svg, "rect", { x: X0, width: X1 - X0, y: ys(2), height: ys(-2) - ys(2), fill: "#eef1f3" });
        el(svg, "rect", { x: X0, width: X1 - X0, y: ys(1), height: ys(-1) - ys(1), fill: "#e1e6ea" });
        axes(svg, X0, X1, Y0, Y1, [1, 4, 8, 12, 16].map((v) => [v, String(v)]), [-3, -2, -1, 0, 1, 2, 3].map((v) => [v, String(v)]), xs, ys,
          tr("圈面积 r×s", "loop area r×s"), tr("(W − W_{exact}) / SE", "(W − W_{exact}) / SE"));
        rows.forEach((r) => {
          const dx = r.L === 16 ? -0.12 : 0.12, col = r.L === 16 ? TEAL : "#0e4f46";
          const m = ebar(svg, xs(r.A + dx), ys(r.z), ys(r.z), ys(r.z), col, r.L === 16 ? "c" : "sq",
            `L=${r.L} β=${r.beta} ${r.R}×${r.T}: ${r.m.toExponential(3)} ± ${r.se.toExponential(1)}, exact ${r.ex.toExponential(3)}, z=${r.z}`);
          void m;
        });
        el(svg, "circle", { cx: X0 + 20, cy: Y0 + 10, r: 5, fill: TEAL });
        el(svg, "text", { x: X0 + 32, y: Y0 + 14, "font-size": 11, fill: INK }, "L = 16");
        el(svg, "rect", { x: X0 + 85, y: Y0 + 5, width: 10, height: 10, fill: "#fff", stroke: "#0e4f46", "stroke-width": 1.8 });
        el(svg, "text", { x: X0 + 102, y: Y0 + 14, "font-size": 11, fill: INK }, "L = 32");
        const mz = Math.max(...rows.map((r) => Math.abs(r.z)));
        $("loops-out").textContent = tr(`β = ${beta}：${rows.length} 个圈，最大 |z| = ${mz.toFixed(2)}，模型只在 L = 8 训练`,
          `β = ${beta}: ${rows.length} loops, max |z| = ${mz.toFixed(2)}, model trained at L = 8 only`);
      }
    }
    group("loops-sys", (v) => {
      sys = v;
      beta = v === "u1" ? "12" : "12";
      document.querySelectorAll(`#loops-beta-${v} button`).forEach((x) => x.setAttribute("aria-pressed", x.dataset.v === beta));
      draw();
    });
    group("loops-beta-u1", (v) => ((beta = v), draw()));
    group("loops-beta-su3", (v) => ((beta = v), draw()));
    group("loops-view", (v) => ((view = v), draw()));
    group("loops-L", (v) => ((L = v), draw()));
    if (/loops=su3/.test(location.search)) document.querySelector('#loops-sys button[data-v="su3"]').click();
    draw();
    onLang(draw);
  }

  // ====================================================================== Fig. 8: double-well runs per model
  function initDWRuns() {
    const D = window.ASTRA_DWRUNS;
    if (!D || !$("dwr-svg")) return;
    const svg = $("dwr-svg"), PE = 0.8153002798333532;
    let mode = "scratch", runs = true;
    const X0 = 70, X1 = 560, Y0 = 14, Y1 = 240;
    const ys = (p) => Y1 - ((p - 0.76) / 0.26) * (Y1 - Y0);
    function draw() {
      svg.innerHTML = "";
      const G = mode === "scratch"
        ? [[tr("路径空间反向 KL", "reverse KL"), D.A_rkl, CORAL], ["ASTRA", D.E_full, TEAL], [tr("精确样本", "exact samples"), D.G_exact, GRAY]]
        : [[tr("只用训练算法", "training alg. only"), D.recovery["A_endpoint_a0.0"].map((v) => [v]), CORAL],
           [tr("+10% 高斯路径", "+10% Gaussian paths"), D.recovery["A_endpoint_a0.1"].map((v) => [v]), TEAL],
           [tr("+25% 高斯路径", "+25% Gaussian paths"), D.recovery["A_endpoint_a0.25"].map((v) => [v]), TEAL]];
      const xs = (g) => X0 + ((g + 0.5) / 3) * (X1 - X0);
      axes(svg, X0, X1, Y0, Y1, G.map((g, i) => [i, g[0]]), [0.8, 0.85, 0.9, 0.95, 1.0].map((v) => [v, v.toFixed(2)]), xs, ys, "",
        tr("右阱概率 P_{R}", "right-well probability P_{R}"));
      el(svg, "line", { x1: X0, x2: X1, y1: ys(PE), y2: ys(PE), stroke: INK, "stroke-width": 1, "stroke-dasharray": "5 4" });
      let nCol = 0;
      G.forEach(([lab, models, col], g) => {
        const means = models.map((r) => r.reduce((a, b) => a + b, 0) / r.length);
        models.forEach((r, s) => {
          const x = xs(g) + (s - 2) * 26;
          if (runs && r.length > 1)
            r.forEach((v, j) => el(svg, "circle", { cx: x + ((j % 4) - 1.5) * 3, cy: ys(Math.max(0.765, Math.min(1.015, v))), r: 2.2, fill: col, opacity: 0.35 }));
          const mk = el(svg, "circle", { cx: x, cy: ys(Math.min(1.015, means[s])), r: 6, fill: col, stroke: "#fff", "stroke-width": 1.3 });
          const t = el(mk, "title", {});
          t.textContent = `${lab}, ${tr("模型", "model")} ${s}: P_R = ${means[s].toFixed(3)}` + (r.length > 1 ? ` (${r.length} ${tr("次运行", "runs")})` : "");
          if (means[s] > 0.95) nCol++;
        });
      });
      $("dwr-out").textContent = mode === "scratch"
        ? tr("每个大点是一个模型（16 次运行的平均），小点是单次运行。", "Large dots are models (mean of 16 runs), small dots single runs.")
        : tr("模型先只在右阱组态上拟合，再继续训练。", "Models first fitted to right-well configurations, then trained on.");
    }
    group("dwr-mode", (v) => ((mode = v), draw()));
    $("dwr-runs").addEventListener("change", (e) => ((runs = e.target.checked), draw()));
    draw();
    onLang(draw);
  }

  // ====================================================================== Fig. 1: HMC chains freezing as beta grows
  function initHMC() {
    const H = window.ASTRA_HMC;
    if (!H || !$("hmc-svg")) return;
    const PTS = [["L8_b2", 2, 8], ["L16_b7_cold", 7, 16], ["L16_b24", 24, 16]];
    const svg = $("hmc-svg"), tsvg = $("tau-svg");
    let sel = 0, prog = 0, playing = false, seq = false, last = 0;
    const X0 = 60, X1 = 580, Y0 = 14, Y1 = 200;
    const COLS = ["#d9644a", "#e0a03a", "#8e3b12", "#b5523b", "#c97b4a", "#6f2f1f"];
    function drawChains() {
      svg.innerHTML = "";
      const [key, beta, L] = PTS[sel], D = H.chains[key];
      const xs = (t) => X0 + (t / D.tmax) * (X1 - X0), ys = (q) => (Y0 + Y1) / 2 - q * 18;
      axes(svg, X0, X1, Y0, Y1, [0, 0.25, 0.5, 0.75, 1].map((f) => [f * D.tmax, D.tmax > 5000 ? (f * D.tmax / 1e5).toFixed(1) : String(Math.round(f * (D.tmax + 1)))]),
        [-4, -2, 0, 2, 4].map((q) => [q, String(q)]), xs, ys,
        D.tmax > 5000 ? tr("HMC 轨迹（×10⁵）", "HMC trajectories (×10⁵)") : tr("HMC 轨迹", "HMC trajectories"), tr("拓扑荷 Q", "topological charge Q"));
      const tcut = prog * D.tmax;
      let changes = 0;
      D.ch.forEach((c, k) => {
        let d = "", prev = null;
        for (let i = 0; i < c.length; i++) {
          const [t, q] = c[i];
          if (t > tcut) break;
          if (prev === null) d += `M${xs(t).toFixed(1)},${ys(q).toFixed(1)}`;
          else {
            d += `L${xs(t).toFixed(1)},${ys(prev).toFixed(1)}L${xs(t).toFixed(1)},${ys(q).toFixed(1)}`;
            if (q !== prev) changes++;
          }
          prev = q;
        }
        if (prev !== null) d += `L${xs(tcut).toFixed(1)},${ys(prev).toFixed(1)}`;
        el(svg, "path", { d, fill: "none", stroke: COLS[k % 6], "stroke-width": D.tmax > 5000 ? 2 : 1.1, opacity: 0.9, transform: `translate(0,${(k - 2.5) * 1.6})` });
      });
      $("hmc-out").textContent = tr(`β = ${beta}，L = ${L}，${D.ch.length} 条链：${Math.round(tcut).toLocaleString()} 条轨迹内 Q 改变 ${changes} 次`,
        `β = ${beta}, L = ${L}, ${D.ch.length} chains: Q changed ${changes} times in ${Math.round(tcut).toLocaleString()} trajectories`);
    }
    function drawTau() {
      tsvg.innerHTML = "";
      const TX0 = 60, TX1 = 580, TY0 = 10, TY1 = 120;
      const xs = (b) => TX0 + (b / 25) * (TX1 - TX0), ys = (v) => TY1 - (Math.log10(v) / 6) * (TY1 - TY0);
      axes(tsvg, TX0, TX1, TY0, TY1, [0, 5, 10, 15, 20, 25].map((v) => [v, String(v)]), [[1, "1"], [100, "10²"], [1e4, "10⁴"]], xs, ys, tr("耦合 β", "coupling β"), "τ_{int}(Q)");
      let d = "";
      H.tau.conv.forEach(([b, t], i) => (d += (i ? "L" : "M") + xs(b) + "," + ys(t)));
      el(tsvg, "path", { d, fill: "none", stroke: INK, "stroke-width": 1.5 });
      H.tau.conv.forEach(([b, t]) => el(tsvg, "circle", { cx: xs(b), cy: ys(t), r: 3.5, fill: INK }));
      H.tau.lower.forEach((b) => {
        el(tsvg, "line", { x1: xs(b), x2: xs(b), y1: ys(H.tau.cap), y2: ys(H.tau.cap) - 16, stroke: CORAL, "stroke-width": 1.6 });
        el(tsvg, "path", { d: `M${xs(b) - 4},${ys(H.tau.cap) - 12}L${xs(b)},${ys(H.tau.cap) - 19}L${xs(b) + 4},${ys(H.tau.cap) - 12}Z`, fill: CORAL });
      });
      el(tsvg, "text", { x: xs(12.6), y: ys(H.tau.cap) + 4, "font-size": 10.5, fill: CORAL }, tr("2×10⁴ 条轨迹内估不出", "not determined in 2×10⁴"));
      const b = PTS[sel][1];
      el(tsvg, "line", { x1: xs(b), x2: xs(b), y1: TY0, y2: TY1, stroke: TEAL, "stroke-width": 2, opacity: 0.7 });
      el(tsvg, "text", { x: xs(b) + 5, y: TY1 - 6, "font-size": 11, fill: TEAL }, `β = ${b}`);
    }
    function render() {
      drawChains();
      drawTau();
      document.querySelectorAll("#hmc-pt button").forEach((x, i) => x.setAttribute("aria-pressed", i === sel));
      if (!playing) $("hmc-play").textContent = prog >= 1 ? tr("重放", "replay") : tr("播放", "play");
    }
    function tick(ts) {
      if (!playing) return;
      if (ts - last > 30) {
        last = ts;
        prog = Math.min(1, prog + 0.012);
        render();
        if (prog >= 1) {
          if (seq && sel < PTS.length - 1) {
            sel++;
            prog = 0;
          } else {
            playing = seq = false;
            $("hmc-play").textContent = tr("重放", "replay");
          }
        }
      }
      requestAnimationFrame(tick);
    }
    function start(seqMode) {
      playing = true;
      seq = seqMode;
      $("hmc-play").textContent = tr("暂停", "pause");
      requestAnimationFrame(tick);
    }
    $("hmc-play").addEventListener("click", () => {
      if (playing) {
        playing = false;
        $("hmc-play").textContent = tr("播放", "play");
        return;
      }
      if (prog >= 1) {
        if (sel === PTS.length - 1) sel = 0;
        prog = 0;
      }
      start(true);
    });
    document.querySelectorAll("#hmc-pt button").forEach((b, i) =>
      b.addEventListener("click", () => {
        sel = i;
        prog = 0;
        start(false);
      })
    );
    prog = 1;
    sel = 2;
    render();
    onLang(render);
    const hs = location.search.match(/hmc_sel=(\d)/);
    if (hs) {
      sel = +hs[1];
      render();
      return;
    }
    const io = new IntersectionObserver((es) => {
      if (es[0].isIntersecting) {
        sel = 0;
        prog = 0;
        start(true);
        io.disconnect();
      }
    }, { threshold: 0.5 });
    io.observe(svg);
  }

  // ====================================================================== Fig. 6: surviving ancestors
  function initAnc() {
    const A = window.ASTRA_ANC;
    if (!A || !$("anc-svg")) return;
    const svg = $("anc-svg");
    function draw() {
      svg.innerHTML = "";
      // (a) per-run ancestors
      const X0 = 60, X1 = 290, Y0 = 24, Y1 = 230;
      const ys = (v) => Y1 - (Math.log10(v) / 3) * (Y1 - Y0);
      const PTS = [["16_24", "L=16, β=24"], ["32_12", "L=32, β=12"]];
      const xs = (i) => X0 + ((i + 0.5) / 2) * (X1 - X0);
      axes(svg, X0, X1, Y0, Y1, PTS.map((p, i) => [i, p[1]]), [[1, "1"], [10, "10"], [100, "100"], [1000, "1000"]], xs, ys, "", tr("存活的初始祖先（每次运行）", "surviving ancestors per run"));
      el(svg, "text", { x: X0, y: 12, "font-size": 12, "font-weight": 700, fill: INK }, tr("(a) 有无学习残差", "(a) with and without the residual"));
      PTS.forEach(([k], i) => {
        [["full", TEAL, -26], ["analytic_base", "#e0a03a", 26]].forEach(([m, col, dx]) => {
          const v = A.runs[k][m], med = v[Math.floor(v.length / 2) - 1] / 2 + v[Math.floor(v.length / 2)] / 2;
          v.forEach((a, j) => el(svg, "circle", { cx: xs(i) + dx + ((j % 5) - 2) * 4, cy: ys(Math.max(1, a)), r: 2.6, fill: col, opacity: 0.45 }));
          el(svg, "line", { x1: xs(i) + dx - 14, x2: xs(i) + dx + 14, y1: ys(med), y2: ys(med), stroke: col, "stroke-width": 3 });
          el(svg, "text", { x: xs(i) + dx, y: ys(med) - 7, "text-anchor": "middle", "font-size": 11, "font-weight": 700, fill: col }, Number.isInteger(med) ? String(med) : med.toFixed(1));
        });
      });
      el(svg, "circle", { cx: X0 + 14, cy: Y1 - 34, r: 4.5, fill: TEAL });
      el(svg, "text", { x: X0 + 24, y: Y1 - 30, "font-size": 11.5, fill: INK }, "ASTRA");
      el(svg, "circle", { cx: X0 + 14, cy: Y1 - 16, r: 4.5, fill: "#e0a03a" });
      el(svg, "text", { x: X0 + 24, y: Y1 - 12, "font-size": 11.5, fill: INK }, tr("未训练 ASTRA", "untrained ASTRA"));
      // (b) volume scaling
      const B0 = 370, B1 = 590;
      const vx = (V) => B0 + ((Math.log10(V) - 1.7) / 1.45) * (B1 - B0), vy = (f) => Y1 - ((Math.log10(f) + 1.45) / 1.35) * (Y1 - Y0);
      axes(svg, B0, B1, Y0, Y1, [[64, "64"], [256, "256"], [1024, "1024"]], [[0.05, "0.05"], [0.1, "0.1"], [0.2, "0.2"], [0.5, "0.5"]], vx, vy, tr("体积 V = L²", "volume V = L²"), "N_{anc} / N");
      el(svg, "text", { x: B0, y: 12, "font-size": 12, "font-weight": 700, fill: INK }, tr("(b) 沿固定物理线", "(b) along the lines"));
      el(svg, "line", { x1: vx(60), x2: vx(1300), y1: vy(0.2 * Math.pow(60 / 256, -1)), y2: vy(0.2 * Math.pow(1300 / 256, -1)), stroke: GRAY, "stroke-dasharray": "5 4" });
      el(svg, "text", { x: vx(700), y: vy(0.075) - 4, "font-size": 10.5, fill: GRAY }, "∝ 1/V");
      [["3/32", TEAL, "c"], ["5/32", "#0e4f46", "sq"]].forEach(([ln, col, sh]) => {
        const pts = A.vol[ln];
        let d = "";
        pts.forEach(([L, b, n], i) => (d += (i ? "L" : "M") + vx(L * L) + "," + vy(n / 1024)));
        el(svg, "path", { d, fill: "none", stroke: col, "stroke-width": 1.6 });
        pts.forEach(([L, b, n, r]) => {
          const m = sh === "c" ? el(svg, "circle", { cx: vx(L * L), cy: vy(n / 1024), r: 4.5, fill: col }) : el(svg, "rect", { x: vx(L * L) - 4, y: vy(n / 1024) - 4, width: 8, height: 8, fill: col });
          const t = el(m, "title", {});
          t.textContent = `β/L²=${ln}, L=${L}, β=${b}: N_anc ≈ ${n} (${r} ${tr("次运行", "runs")})`;
        });
        const ly = ln === "3/32" ? Y1 - 34 : Y1 - 16;
        el(svg, "line", { x1: B0 + 12, x2: B0 + 30, y1: ly, y2: ly, stroke: col, "stroke-width": 1.6 });
        if (sh === "c") el(svg, "circle", { cx: B0 + 21, cy: ly, r: 4, fill: col });
        else el(svg, "rect", { x: B0 + 17, y: ly - 4, width: 8, height: 8, fill: col });
        el(svg, "text", { x: B0 + 36, y: ly + 4, "font-size": 11.5, fill: INK }, `β/L² = ${ln}`);
      });
    }
    draw();
    onLang(draw);
  }

  // ====================================================================== Fig. 3 (v2): particles sorted into charge sectors
  function initRun2() {
    const R = window.ASTRA_RUN;
    if (!R || !$("sec-canvas")) return;
    const N = R.N, F = R.t.length, Q = b64(R.q, Int8Array), RI = b64(R.rs_index, Int16Array);
    const cv = $("sec-canvas"), g = cv.getContext("2d");
    const W = cv.width, H = cv.height, QS = [-6, -5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6];
    const colW = W / 13, dot = 5, perRow = Math.floor((colW - 6) / dot), base = H - 34;
    const beff = (t) => R.beta / (1 + 4 * R.beta * Math.pow(2 * (1 - t), 2));
    const rsF = R.rs.map((st) => R.step.findIndex((x) => x > st));
    let f = 0, playing = false, last = 0, flash = 0;
    const slider = $("sec-frame");
    slider.max = F - 1;
    const tl = $("sec-time");
    const TX0 = 40, TX1 = 580, TY0 = 8, TY1 = 52;
    const tx = (t) => TX0 + t * (TX1 - TX0), ty = (b) => TY1 - ((Math.log10(b) + 1.5) / (Math.log10(30) + 1.5)) * (TY1 - TY0);
    let mark;
    function drawTime() {
      tl.innerHTML = "";
      el(tl, "line", { x1: TX0, x2: TX1, y1: TY1, y2: TY1, stroke: INK, "stroke-width": 0.8 });
      let d = "";
      for (let i = 0; i <= 100; i++) d += (i ? "L" : "M") + tx(i / 100).toFixed(1) + "," + ty(beff(i / 100)).toFixed(1);
      el(tl, "path", { d, fill: "none", stroke: TEAL, "stroke-width": 2 });
      R.rs.forEach((st) => el(tl, "line", { x1: tx(st / R.T), x2: tx(st / R.T), y1: TY1, y2: TY1 + 7, stroke: CORAL, "stroke-width": 1.6 }));
      [0, 0.25, 0.5, 0.75, 1].forEach((v) => el(tl, "text", { x: tx(v), y: TY1 + 20, "text-anchor": "middle", "font-size": 11, fill: GRAY }, String(v)));
      el(tl, "text", { x: TX0 + 4, y: TY0 + 8, "font-size": 10.5, fill: TEAL }, tr("物理项耦合 β_{eff}(t)，对数轴", "physics-term coupling β_{eff}(t), log scale"));
      el(tl, "text", { x: TX1, y: TY1 + 34, "text-anchor": "end", "font-size": 10.5, fill: INK }, tr("路径时间 t（红色刻度 = 重采样）", "path time t (red ticks = resampling)"));
      mark = el(tl, "circle", { r: 5, fill: CORAL, stroke: "#fff", "stroke-width": 1.2 });
    }
    function render() {
      g.clearRect(0, 0, W, H);
      const off = f * N, prev = f > 0 ? (f - 1) * N : off, cnt = {};
      const exact = R.exact;
      // particle-count grid
      g.font = "18px -apple-system, sans-serif";
      g.textAlign = "left";
      [200, 400, 600, 800].forEach((n) => {
        const y = base - Math.ceil(n / perRow) * dot;
        if (y < 14) return;
        g.strokeStyle = "#eef0f3";
        g.lineWidth = 1;
        g.beginPath();
        g.moveTo(0, y);
        g.lineTo(W, y);
        g.stroke();
        g.fillStyle = "#9aa1ad";
        g.fillText(String(n), 4, y - 4);
      });
      // column labels, exact level
      QS.forEach((q, c) => {
        const x0 = c * colW;
        if (Math.abs(q) <= 2) {
          const n = (exact[q] || 0) * N, rows = Math.ceil(n / perRow);
          const y = base - rows * dot;
          g.strokeStyle = INK;
          g.lineWidth = 2;
          g.beginPath();
          g.moveTo(x0 + 2, y);
          g.lineTo(x0 + colW - 2, y);
          g.stroke();
        }
        g.fillStyle = "#5b6472";
        g.font = "22px -apple-system, sans-serif";
        g.textAlign = "center";
        g.fillText(q === -6 ? "≤−6" : q === 6 ? "≥6" : String(q), x0 + colW / 2, H - 8);
      });
      let hops = 0;
      for (let i = 0; i < N; i++) {
        const q = Math.max(-6, Math.min(6, Q[off + i]));
        const c = q + 6, k = cnt[c] || 0;
        cnt[c] = k + 1;
        const ep = R.epoch[f], resampled = f > 0 && ep > R.epoch[f - 1];
        const pi = resampled ? RI[(ep - 1) * N + i] : i;          // parent slot across a resampling step
        const changed = f > 0 && Q[prev + pi] !== Q[off + i];
        if (changed) hops++;
        const x = c * colW + 3 + (k % perRow) * dot, y = base - (Math.floor(k / perRow) + 1) * dot;
        if (y < 2) continue;
        g.fillStyle = changed ? CORAL : QCOL(q);
        g.fillRect(x, y, dot - 1, dot - 1);
      }
      if (flash > 0) {
        g.fillStyle = `rgba(217,100,74,${0.18 * flash})`;
        g.fillRect(0, 0, W, base);
      }
      const t = R.t[f];
      mark.setAttribute("cx", tx(t));
      mark.setAttribute("cy", ty(beff(t)));
      slider.value = f;
      const e = R.epoch[f];
      $("sec-out").innerHTML = `t = ${t.toFixed(3)} · β<sub>eff</sub> = ${beff(t).toFixed(2)} · ` +
        tr(`本帧换了扇区的粒子 ${hops} 个 · 重采样 ${e}/${R.rs.length} 次 · 存活祖先 ${R.alive[f]}`, `${hops} particles changed sector this frame · resamplings ${e}/${R.rs.length} · surviving ancestors ${R.alive[f]}`);
    }
    function setLabel() {
      $("sec-play").textContent = playing ? tr("暂停", "pause") : f === F - 1 ? tr("重放", "replay") : tr("播放", "play");
    }
    function tick(ts) {
      if (!playing) return;
      if (ts - last > 1000 / 22) {
        last = ts;
        if (f < F - 1) {
          f++;
          if (rsF.includes(f)) flash = 1;
        } else {
          playing = false;
          setLabel();
        }
      }
      flash = Math.max(0, flash - 0.05);
      render();
      requestAnimationFrame(tick);
    }
    $("sec-play").addEventListener("click", () => {
      if (!playing && f === F - 1) f = 0;
      playing = !playing;
      setLabel();
      if (playing) requestAnimationFrame(tick);
    });
    slider.addEventListener("input", () => {
      f = +slider.value;
      playing = false;
      setLabel();
      render();
    });
    document.querySelectorAll("#sec-jumps button").forEach((b) =>
      b.addEventListener("click", () => {
        f = R.t.findIndex((x) => x >= +b.dataset.jump - 1e-9);
        if (f < 0) f = F - 1;
        playing = false;
        setLabel();
        render();
      })
    );
    const full = () => {
      drawTime();
      setLabel();
      render();
    };
    full();
    onLang(full);
    const qt = location.search.match(/run_t=([\d.]+)/);
    if (qt) {
      f = R.t.findIndex((x) => x >= +qt[1] - 1e-9);
      if (f < 0) f = F - 1;
      render();
      return;
    }
    const io = new IntersectionObserver((es) => {
      if (es[0].isIntersecting && !playing && f === 0) {
        playing = true;
        setLabel();
        requestAnimationFrame(tick);
        io.disconnect();
      }
    }, { threshold: 0.5 });
    io.observe(cv);
  }

  function init() {
    initRun2();
    initHMC();
    initAnc();
    initLoops();
    initDWRuns();
    initLoop();
    initParticles();
    initRun();
    initPair();
    initDW();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();

// tabs inside a demo box: buttons with data-tab show one .tab and hide its siblings
document.querySelectorAll(".tabs").forEach((bar) => {
  const btns = bar.querySelectorAll("button[data-tab]");
  btns.forEach((b) =>
    b.addEventListener("click", () => {
      btns.forEach((x) => {
        x.setAttribute("aria-pressed", x === b);
        document.getElementById(x.dataset.tab).hidden = x !== b;
      });
    })
  );
});
