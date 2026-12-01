// APT blog: language switch (EN / 中文 / both) and KaTeX rendering. Figure code lives in parts/*.js.
(function () {
  "use strict";
  function setLang(l) {
    if (!["zh", "en", "both"].includes(l)) return;
    document.body.className = "lang-" + l;
    document.documentElement.lang = l === "en" ? "en" : "zh-CN";
    document.querySelectorAll(".switch button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.lang === l));
    try { localStorage.setItem("apt-blog-lang", l); } catch (e) {}
    document.querySelectorAll("option[data-zh]").forEach((o) => (o.textContent = l === "en" ? o.dataset.en : o.dataset.zh));
  }
  document.querySelectorAll(".switch button").forEach((b) => b.addEventListener("click", () => setLang(b.dataset.lang)));
  try { const l = localStorage.getItem("apt-blog-lang"); if (l) setLang(l); } catch (e) {}
  const ql = location.search.match(/lang=(zh|en|both)/);
  if (ql) setLang(ql[1]);
  function math() {
    if (window.renderMathInElement)
      renderMathInElement(document.body, { delimiters: [{ left: "$$", right: "$$", display: true }, { left: "$", right: "$", display: false }], throwOnError: false });
    else setTimeout(math, 50);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", math);
  else math();
})();
