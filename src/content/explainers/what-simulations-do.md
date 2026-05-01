---
title: What simulations actually do (and do not do)
description: A concise view of what simulation outputs can support and what they cannot prove.
published: 2026-02-10
draft: false
tags:
  - methods
  - inference
---

Simulations are structured experiments, not direct mirrors of reality. They encode assumptions about
physics, numerics, and initial conditions, then propagate those assumptions forward.

Used well, they help test analysis strategies, calibrate models, and map sensitivity to uncertain inputs.
Used poorly, they can create false confidence when one setup is treated as ground truth.

A useful rule is simple: simulations can support comparison and stress-testing, but they do not remove
model uncertainty by themselves.
