(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const all = (sel) => Array.from(document.querySelectorAll(sel));
  const root = document.documentElement;
  const text = (en, zh) => (root.dataset.lang === "zh" ? zh : en);
  const icon = (name) => '<svg class="icon" aria-hidden="true"><use href="#' + name + '"></use></svg>';
  function keep(key, value) {
    const url = new URL(location.href);
    const param = key === "site-lang" ? "lang" : "theme";
    if (url.searchParams.has(param)) {
      url.searchParams.set(param, value);
      try {
        history.replaceState(null, "", url.href);
      } catch {}
    }
    try {
      localStorage.setItem(key, value);
    } catch {}
  }
  function applyLanguage() {
    root.lang = text("en", "zh-CN");
    $("nav").ariaLabel = text("Main navigation", "主导航");
    all("[data-en]").forEach((node) => {
      const label = node.dataset[root.dataset.lang];
      if (node.tagName === "IMG") {
        node.alt = label;
        return;
      }
      if (node.tagName === "INPUT") node.placeholder = label;
      node.setAttribute("aria-label", label);
      node.title = label;
    });
  }
  applyLanguage();
  $("language").onclick = () => {
    root.dataset.lang = text("zh", "en");
    keep("site-lang", root.dataset.lang);
    applyLanguage();
  };
  $("theme").onclick = () => {
    const dark = root.dataset.theme === "dark";
    root.dataset.theme = dark ? "light" : "dark";
    keep("theme", root.dataset.theme);
  };
  function menu(show) {
    $("nav").classList.toggle("open", show);
    $("burger").setAttribute("aria-expanded", String(show));
    $("burger").innerHTML = icon(show ? "close" : "menu");
  }
  $("burger").onclick = () => menu(!$("nav").classList.contains("open"));
  document.addEventListener("click", (e) => {
    if ($("nav").classList.contains("open") && !e.composedPath().includes($("burger"))) menu(false);
  });
  document.addEventListener("focusin", (e) => {
    if (!e.target.closest(".masthead")) menu(false);
  });
  const onpage = all('nav a[href^="#"]');
  function mark() {
    const nearBottom = scrollY > 100 && scrollY + innerHeight >= document.documentElement.scrollHeight - 4;
    const active = onpage.filter((a) => $(a.hash.slice(1)).getBoundingClientRect().top <= Math.max(112, innerHeight * 0.32)).pop();
    const current = (nearBottom && onpage.find((a) => a.hash === "#news")) || active || onpage[0];
    onpage.forEach((a) => (a === current ? a.setAttribute("aria-current", "location") : a.removeAttribute("aria-current")));
  }
  window.addEventListener("scroll", mark, { passive: true });
  window.addEventListener("resize", mark);
  window.addEventListener("hashchange", mark);
  mark();
  all("dialog").forEach((d) => {
    d.querySelector(".dismiss").onclick = () => d.close();
    d.addEventListener("click", (e) => {
      const b = d.getBoundingClientRect();
      if (e.target === d && (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom)) d.close();
    });
  });

  // Search across both languages, including the full publication list.
  const index = JSON.parse($("index").textContent);
  const papers = [
    ["ASTRA: Action-based stochastic transport for lattice field theory", "2611.41356", "拓扑冻结 随机输运"],
    [
      "Round-Trip Updates of Learned Nonequilibrium Hamiltonian Paths: Predictable Acceptance and Generalization in Lattice Field Theory",
      "2607.15682",
      "NHMC 往返更新 哈密顿 采样",
    ],
    ["Stochastic path sampler for lattice field theory", "2606.13790", "SPS 随机路径采样器 JHEP"],
    ["A few-parameter flow for lattice φ⁴ theory fitted by linear least squares", "2605.11199", "最小二乘 归一化流"],
    ["Sequential Autoregressive Block Metropolis–Hastings for Two-Dimensional φ⁴ Lattice Fields", "2512.19575", "自回归"],
    ["Gravitation induced shrinkage of Mercury’s orbit", "https://doi.org/10.1088/1674-1056/ab9f24", "水星轨道"],
  ];
  const results = [
    ...index,
    ...papers.map(([title, id, kw]) => [[title, title, kw], id.startsWith("http") ? id : "https://arxiv.org/abs/" + id]),
    ...["astra", "nhmc"].map((k) => [[k.toUpperCase() + " 互动演示", k.toUpperCase() + " interactive demo"], "#" + k]),
    [["邮箱", "Email"], document.querySelector(".socials a").getAttribute("href")],
    [["物理之外", "Beyond physics"], "#beyond"],
  ];
  function find() {
    const words = $("query").value.toLowerCase().trim().split(/\s+/);
    const list = $("matches");
    list.replaceChildren();
    for (const [titles, href] of results) {
      const label = text(titles[1] || titles[0], titles[0]);
      const haystack = (titles.join(" ") + " " + href).toLowerCase();
      if (!words.every((w) => haystack.includes(w))) continue;
      const link = document.createElement("a");
      link.textContent = label;
      link.href = (document.body.dataset.preview && href[0] === "/" ? "https://qxxmax.github.io" : "") + href;
      if (href.startsWith("#")) {
        link.onclick = (e) => {
          $("finder").close();
          if ($(href.slice(1)).querySelector(".art")) {
            e.preventDefault();
            const btn = $(href.slice(1)).querySelector(".art");
            btn.focus();
            btn.click();
          }
        };
      } else if (!href.startsWith("mailto:")) {
        link.target = "_blank";
        link.rel = "noopener";
        const meta = document.createElement("small");
        meta.textContent = href.startsWith("https:") ? text("Paper", "论文") : "↗";
        link.append(meta);
      }
      list.append(link);
    }
    if (!list.children.length) list.textContent = text("No matches. Try a paper title or a keyword.", "没有匹配项。可以试试论文标题或关键词。");
  }
  function openSearch() {
    if (document.querySelector("dialog[open]")) return;
    $("query").value = "";
    find();
    $("finder").showModal();
    $("query").focus();
  }
  $("query").oninput = find;
  $("query").onkeydown = (e) => {
    if (e.key === "Enter" && !e.isComposing) {
      e.preventDefault();
      $("matches").querySelector("a")?.click();
    }
  };
  $("find").onclick = openSearch;
  window.addEventListener("keydown", (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      openSearch();
    }
    if (e.key === "Escape" && $("nav").classList.contains("open")) {
      menu(false);
      $("burger").focus();
    }
  });

  // Each demo renders the data described in its caption. Controls remain native HTML.
  const samples = JSON.parse($("samples").textContent);
  const dialog = $("explore");
  let stop = () => {},
    redraw = () => {};
  function resetPanel() {
    stop();
    stop = () => {};
    redraw = () => {};
    $("demoBody").replaceChildren();
    $("demoBody").removeAttribute("tabindex");
  }
  dialog.addEventListener("close", () => {
    if (!dialog.open) resetPanel();
  });
  function panel(title, meta, controls, caption) {
    $("demoBody").innerHTML =
      "<h4>" +
      title +
      '</h4><p class="meta">' +
      meta +
      '</p><canvas id="figure" role="img"></canvas><div class="controls">' +
      controls +
      '</div><p class="note">' +
      caption +
      "</p>";
  }
  const styles = getComputedStyle(root);
  function paint(height) {
    const c = $("figure"),
      width = c.clientWidth;
    const dpr = Math.max(2, window.devicePixelRatio || 1);
    c.width = Math.floor(width * dpr);
    c.height = Math.floor(height * dpr);
    c.style.height = height + "px";
    const ctx = c.getContext("2d");
    ctx.scale(dpr, dpr);
    const dark = root.dataset.theme === "dark";
    const ink = styles.getPropertyValue("--body"),
      rule = styles.getPropertyValue("--line");
    const pink = styles.getPropertyValue("--accent"),
      plum = dark ? "#bba0f3" : "#7857b7",
      teal = dark ? "#70d6ca" : "#177168";
    function label(str, x, y, align = "center", color = ink, size = 12) {
      ctx.fillStyle = color;
      ctx.font = "500 " + size + "px -apple-system, system-ui, sans-serif";
      ctx.textAlign = align;
      ctx.fillText(String(str), x, y);
    }
    function line(x1, y1, x2, y2, col = rule) {
      ctx.strokeStyle = col;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }
    return { ctx, width, height, ink, rule, pink, plum, teal, line, label };
  }
  function player(name, max, start, draw, length) {
    const slider = $("frame"),
      button = $("playBtn");
    slider.max = String(max);
    slider.value = String(start);
    slider.setAttribute("aria-label", name);
    let req,
      playing = false;
    const show = () => draw(+slider.value);
    const state = (active) => {
      playing = active;
      button.innerHTML = icon(active ? "pause" : "play");
      button.setAttribute("aria-label", active ? text("Pause", "暂停") : text("Play", "播放"));
    };
    stop = () => {
      cancelAnimationFrame(req);
      state(false);
    };
    button.onclick = () => {
      if (playing) {
        stop();
        return;
      }
      if (+slider.value === max) slider.value = "0";
      const offset = +slider.value,
        init = performance.now();
      state(true);
      function tick(now) {
        if (!playing || !dialog.open) return;
        slider.value = String(Math.min(max, offset + Math.floor(((now - init) * max) / length)));
        show();
        if (+slider.value < max) req = requestAnimationFrame(tick);
        else stop();
      }
      req = requestAnimationFrame(tick);
    };
    slider.oninput = () => {
      stop();
      show();
    };
    state(false);
    redraw = show;
    show();
  }
  const playback =
    '<button id="playBtn" class="icon-btn" type="button"></button><input id="frame" type="range" min="0" step="1"><output id="reading" for="frame"></output>';
  function astra() {
    const { q, frames, L, beta, N } = samples.run;
    panel(
      text("Particles across topological sectors", "不同拓扑扇区中的粒子"),
      "2D U(1) &nbsp;·&nbsp; L = " + L + " &nbsp;·&nbsp; β = " + beta + " &nbsp;·&nbsp; N = " + N,
      playback,
      text(
        "Replay of the ASTRA run used for Figure 1. Each dot represents one particle. The outer columns include the tails. These counts are unweighted.",
        "根据 ASTRA 论文图 1 所用的运行记录重绘。拖动滑块查看各帧，每个点代表一个粒子，两端合并了尾部扇区。这里显示未加权粒子数。"
      )
    );
    player(
      text("Recorded frame", "记录帧"),
      frames.length - 1,
      200,
      (i) => {
        const { t, counts } = frames[i],
          bins = Array(13).fill(0);
        q.forEach((v, j) => (bins[Math.max(0, Math.min(12, v + 6))] += counts[j]));
        const { ctx, width: w, label, line, pink, plum, teal } = paint(246);
        const left = w < 415 ? 7 : 13,
          step = (w - 2 * left) / 13,
          base = 193;
        const size = Math.min(3.2, (step - 3) / 10),
          rh = Math.min(2.07, size * 1.25);
        const xs = bins.map((_, n) => (n === 0 ? "≤−6" : n === 12 ? "≥6" : String(n - 6).replace("-", "−")));
        label(text("Particles", "粒子数"), left + 3, 19, "left");
        line(left, base, w - left, base);
        bins.forEach((number, n) => {
          const x = left + (n + 0.5) * step,
            col = n === 6 ? pink : n < 6 ? plum : teal;
          label(xs[n], x, base + 16, "center", undefined, w < 415 ? 10 : 12);
          if (!number) return;
          label(number, x, base - rh * Math.ceil(number / 10) - 5, "center", col, w < 415 ? 10 : 12);
          ctx.beginPath();
          for (let k = 0; k < number; k++) {
            const cx = x + ((k % 10) - 4.5) * size,
              cy = base - 2 - Math.floor(k / 10) * rh;
            ctx.moveTo(cx + 1, cy);
            ctx.arc(cx, cy, Math.min(size, rh) * 0.414, 0, Math.PI * 2);
          }
          ctx.fillStyle = col;
          ctx.fill();
        });
        label(text("Topological charge Q", "拓扑荷 Q"), w / 2, 233);
        $("reading").value = "t = " + t.toFixed(3);
        $("frame").setAttribute("aria-valuetext", "t = " + t.toFixed(5));
        $("figure").ariaLabel = xs.map((q, i) => "Q " + q + " = " + bins[i]).join(", ");
      },
      11000
    );
  }
  function nhmc() {
    const pairs = samples.models.filter((d) => d[0] === "rt");
    const menus = pairs.map(([, L, k], i) => '<option value="' + i + '">L = ' + L + " · κ = " + k.toFixed(2) + "</option>").join("");
    panel(
      text("Predicted and measured acceptance", "预测接受率与实测接受率"),
      text("2D φ⁴ · Models trained separately at each lattice size and coupling", "二维 φ⁴ · 各格点尺寸与耦合下分别训练的模型"),
      '<label for="model">' + text("Model", "模型") + '</label><select id="model">' + menus + "</select>",
      text(
        "Compare the Gaussian approximation with the observed acceptance for full and truncated round trips. The bars show point estimates.",
        "对比完整往返和截断往返的高斯近似与实测接受率。条形长度表示点估计。"
      )
    );
    $("model").value = "5";
    redraw = () => {
      const [, L, k] = pairs[+$("model").value];
      const { ctx, width: w, line, label, plum, pink } = paint(232);
      const l = 14,
        r = w - 16;
      const rows = samples.models.filter((row) => row[1] === L && row[2] === k);
      const keys = [text("Predicted", "预测"), text("Measured", "实测")];
      const cats = [text("Full round trip", "完整往返"), text("Truncated round trip", "截断往返") + " (s = 12)"];
      const pct = (v) => (v * 100).toFixed(2) + "%";
      const dx = w < 400 ? 100 : 111;
      const size = w < 400 ? 11 : 12;
      [plum, pink].forEach((col, i) => {
        ctx.fillStyle = col;
        ctx.fillRect(l + dx * i, 14, 10, 10);
        label(keys[i], l + dx * i + 16, 24, "left", undefined, 12);
      });
      rows.forEach((row, i) => {
        const top = 51 + i * 87;
        label(cats[i], l, top, "left", undefined, 13);
        [plum, pink].forEach((col, j) => {
          const end = l + (r - l) * row[3 + j],
            y = top + 10 + 19 * j;
          ctx.fillStyle = col;
          ctx.fillRect(l, y, end - l, 11);
          const inside = end + 50 > r;
          label(
            pct(row[3 + j]),
            end + (inside ? -4 : 5),
            y + 10,
            inside ? "right" : "left",
            inside ? (root.dataset.theme === "dark" ? "#222" : "white") : col,
            size
          );
        });
      });
      line(l, 202, r, 202);
      for (let i = 0; i <= 4; i++) label(25 * i + "%", l + (i * (r - l)) / 4, 219, i === 0 ? "left" : i === 4 ? "right" : "center");
      $("figure").ariaLabel = rows.map((row, i) => cats[i] + ", " + keys[0] + " " + pct(row[3]) + ", " + keys[1] + " " + pct(row[4])).join(". ");
    };
    $("model").onchange = redraw;
    redraw();
  }
  function openStudy(id, view, position = 0) {
    const isRoute = id === "rt-figure";
    dialog.classList.toggle("is-route", isRoute);
    const show = (mode) => {
      const isChart = mode === "chart";
      resetPanel();
      dialog.classList.toggle("is-chart", isChart);
      $("largePlot").setAttribute("aria-pressed", String(isChart));
      $("demoView").setAttribute("aria-pressed", String(!isChart));
      $("info").replaceChildren($((isChart ? "figure-info-" : "info-") + id).content.cloneNode(true));
      if (isChart) {
        const detail = ($(id).querySelector("svg.plot") || $(id).querySelector(".chart img")).cloneNode(true);
        detail.classList.add("detail");
        const body = $("demoBody");
        body.append(detail);
        const zoom = isRoute && $("info").querySelector(".rt-zoom");
        const setZoom = (enlarged, fraction = 0) => {
          detail.classList.toggle("zoomed", enlarged);
          body.scrollLeft = enlarged ? fraction * detail.getBoundingClientRect().width - body.clientWidth / 2 : 0;
          if (zoom) {
            zoom.textContent = enlarged ? text("Fit figure", "查看全图") : text("Zoom in", "放大细节");
            $("info").querySelector(".rt-pan").hidden = !enlarged;
            body.tabIndex = enlarged ? 0 : -1;
          }
        };
        if (zoom) {
          setZoom(body.clientWidth < 950, position);
          zoom.onclick = () => setZoom(!detail.classList.contains("zoomed"));
        }
        detail.addEventListener("click", (event) => {
          if (!isRoute && !matchMedia("(max-width:720px)").matches) return;
          const box = detail.getBoundingClientRect(),
            fraction = (event.clientX - box.x) / box.width;
          setZoom(!detail.classList.contains("zoomed"), fraction);
        });
      } else {
        ({ astra, nhmc })[id]();
      }
      dialog.scrollTop = 0;
    };
    $("demoTitle").textContent = isRoute ? text("Round-trip MH · Fig. 1", "往返 MH · 图 1") : id.toUpperCase();
    $("viewModes").hidden = id === "sps" || isRoute;
    $("largePlot").onclick = () => show("chart");
    $("demoView").onclick = () => show("demo");
    dialog.showModal();
    show(view);
  }
  all(".art").forEach((btn) => (btn.onclick = () => openStudy(btn.dataset.study, "demo")));
  all(".chart, .rt-data, .rt-open").forEach(
    (btn) =>
      (btn.onclick = (event) => {
        const box = btn.getBoundingClientRect();
        const position = event.detail && btn.classList.contains("chart") ? (event.clientX - box.x) / box.width : 0;
        openStudy(btn.dataset.key, "chart", position);
      })
  );

  all(".cite").forEach(
    (btn) =>
      (btn.onclick = () => {
        const key = btn.dataset.key;
        $("bib-title").textContent = "BibTeX · " + key.toUpperCase();
        $("bibtext").replaceChildren($("bib-" + key).content.cloneNode(true));
        $("bibtext").firstElementChild.tabIndex = 0;
        const citation = $("bibtext").textContent.trim() + "\n";
        $("saveBib").download = citation.match(/@\w+\{([^,]+)/)[1] + ".bib";
        $("saveBib").href = "data:text/plain;charset=utf-8," + encodeURIComponent(citation);
        $("copied").textContent = "";
        $("copyBib").onclick = async () => {
          try {
            await navigator.clipboard.writeText(citation);
            $("copied").textContent = text("Copied", "已复制");
          } catch {
            const sel = window.getSelection();
            const range = document.createRange();
            range.selectNodeContents($("bibtext").firstElementChild);
            sel.removeAllRanges();
            sel.addRange(range);
            let copied = false;
            try {
              copied = document.execCommand("copy");
            } catch {}
            $("copied").textContent = copied
              ? text("Copied", "已复制")
              : text("Text selected. Use Copy on your device.", "已选中文本，请使用设备的复制功能。");
          }
        };
        $("citation").showModal();
      })
  );
  window.addEventListener("resize", () => {
    if (dialog.open) redraw();
  });
})();
