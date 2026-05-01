---
title: The Universe on a Piece of Paper
description: A pen-and-paper style analytic universe built from a few empirical relations and explored interactively.
published: 2026-05-01
draft: false
tags:
  - methods
  - analytic-model
  - python
---

This is the idea of a universe on a piece of paper: start from a compact set of empirical relations,
write down the equations, and recover a surprising amount of galaxy phenomenology without a full
numerical simulation pipeline.

The interactive panel below exposes that model directly. By changing a few parameters, you can see how
halo growth, stellar assembly, and cosmic star-formation trends respond in real time.

<iframe src="http://localhost:5006/analytic_model" width="100%" height="2220" style="border: 1px solid color-mix(in srgb, currentColor 20%, transparent); border-radius: 1rem; min-height: 2220px; background: rgba(8, 16, 28, 0.12);" title="The Universe on a Piece of Paper interactive plots">
  Start the local Bokeh server and refresh this page to load the interactive plots.
</iframe>

### What you are seeing

- Halo mass function
- Stellar-to-halo mass relation
- Stellar mass function compared to observations
- Specific star formation rate trends
- Cosmic star-formation rate density history

The point is not brute-force complexity. It is that a carefully chosen analytic framework can already
capture broad, testable structure in the galaxy population.

