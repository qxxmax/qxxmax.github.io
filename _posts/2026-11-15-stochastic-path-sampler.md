---
layout: post
title: "SPS: 随机路径采样器 / SPS: stochastic path sampler"
date: 2026-11-15 00:00:00 +0100
description: "从路径熵产生到 Metropolis 修正。From path entropy production to Metropolis correction."
redirect: /assets/blog/sps/
related_posts: false
categories: [learned samplers]
---

<div class="zh" markdown="1">
从只有作用量、没有训练样本的采样问题出发，介绍 SPS 的正反路径、训练目标、路径权重和 Metropolis 修正。正文包含论文原图和两个交互演示。

[阅读全文与交互图](/assets/blog/sps/)

</div>

<div class="en" markdown="1">
Starting from an action and no training samples, this post introduces SPS through its forward and backward paths, training objective, path weights, and Metropolis correction. It includes figures from the paper and two interactive demos.

[Read the full post and interactive figures](/assets/blog/sps/)

</div>

[S. Chen, M. Qian, G. Aarts, B. Lucini, and K. Zhou, _Stochastic Path Sampler For Lattice Field Theory_, arXiv:2606.13790](https://arxiv.org/abs/2606.13790).
