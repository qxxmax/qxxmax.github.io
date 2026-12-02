// IBP blog: language switch (EN / 中文 / both, ?lang= URL parameter) and KaTeX rendering.
(function () {
  "use strict";
  function setLang(l) {
    if (!["zh", "en", "both"].includes(l)) return;
    document.body.className = "lang-" + l;
    document.documentElement.lang = l === "en" ? "en" : "zh-CN";
    document.querySelectorAll(".switch button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.lang === l));
    try { localStorage.setItem("ibp-blog-lang", l); } catch (e) {}
  }
  document.querySelectorAll(".switch button").forEach((b) => b.addEventListener("click", () => setLang(b.dataset.lang)));
  try { const l = localStorage.getItem("ibp-blog-lang"); if (l) setLang(l); } catch (e) {}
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
