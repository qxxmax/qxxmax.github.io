---
layout: page
permalink: /publications/
title: publications
title_zh: 论文
description: <span class="en">Journal articles and preprints, newest first in each section.</span><span class="zh">已发表论文和预印本分列，组内按时间倒序。</span>
nav: true
nav_order: 2
background_class: page-bg-youzitsu
_styles: |
  .publications h2.bibliography {
    color: var(--global-theme-color);
    font-weight: 600;
    text-align: left;
  }
---

{% include bib_search.liquid %}

<div class="publications">

{% comment %}Journal articles can also have an arXiv ID. Use the venue to keep the groups disjoint.{% endcomment %}

<h2 class="year bibliography">
  <span class="en">Publications</span>
  <span class="zh">已发表论文</span>
</h2>

{% bibliography -f papers -q @*[abbr!=arXiv] %}

<h2 class="year bibliography">
  <span class="en">ePrints</span>
  <span class="zh">预印本</span>
</h2>

{% bibliography -f papers -q @*[abbr=arXiv] %}

</div>
