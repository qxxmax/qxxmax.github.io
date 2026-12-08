---
layout: default
permalink: /blog/
title: blog
title_zh: 博客
nav: true
nav_order: 8
sitemap: true
background_class: page-bg-aobuta
# one section per category (post front matter: categories: [...]); titles are "中文 / English"
sections:
  - key: learned samplers
    en: Learned samplers
    zh: 学习型采样器
  - key: exact methods
    en: Exact methods
    zh: 精确方法
  - key: essays
    en: Essays
    zh: 随笔
---

<div class="post{% if page.background_class %} anime-page {{ page.background_class }}{% endif %}">

{% for sec in page.sections %}
{% assign posts = site.posts | where_exp: "p", "p.categories contains sec.key" %}
{% if posts.size > 0 %}

<h2 class="blog-section"><span class="en">{{ sec.en }}</span><span class="zh">{{ sec.zh }}</span></h2>
<ul class="blog-index">
{% for post in posts %}
{% assign parts = post.title | split: " / " %}
{% assign href = post.redirect | default: post.url %}
<li>
  <a href="{{ href | relative_url }}"><span class="en">{{ parts | last }}</span><span class="zh">{{ parts | first }}</span></a>
  <span class="post-meta"> &middot; {{ post.date | date: '%Y-%m-%d' }}</span>
</li>
{% endfor %}
</ul>
{% endif %}
{% endfor %}

{% if site.posts.size == 0 %}

<p>
  <span class="en">Nothing here yet.</span>
  <span class="zh">暂时还没有博客。</span>
</p>
{% endif %}

</div>
