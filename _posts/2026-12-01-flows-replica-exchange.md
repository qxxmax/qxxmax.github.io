---
layout: post
title: "缓解拓扑冻结的副本交换：流省下了力 / Flows in replica exchange against topological freezing: fewer forces per sample"
date: 2026-12-01 00:30:00 +0100
description: "归一化流替换副本交换，在二维 U(1) 上按力计和按 GPU 时间计的两笔账。Normalizing flows in replica exchange for 2D U(1), counted in forces and in GPU time."
redirect: /assets/blog/apt/
related_posts: false
categories: [learned samplers]
---

<div class="zh" markdown="1">
把并行回火里相邻副本的普通交换换成学习到的归一化流映射。梯子变短，每个独立样本所需的规范力少 1.4 到 2.9 倍，平衡更快；按 GPU 时间算却贵得多。正文包含中英文讲解、交互图和推导。

[阅读全文与交互图](/assets/blog/apt/)
</div>

<div class="en" markdown="1">
Replacing the plain swap between neighbouring replicas in parallel tempering by a learned normalizing-flow map. The ladder gets shorter, an independent sample needs 1.4 to 2.9 times fewer gauge forces and equilibration is faster, while GPU time grows far larger. Bilingual text, interactive figures and derivations.

[Read the full post and interactive figures](/assets/blog/apt/)
</div>

[NHMC blog](/assets/blog/nhmc/) · [SPS blog](/assets/blog/sps/)
