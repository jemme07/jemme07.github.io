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

<section style="background: #ffffff; border: 1px solid #d9e1ea; border-radius: 1rem; padding: 0.8rem; box-shadow: 0 16px 34px rgba(15, 23, 42, 0.08);">
  <iframe src="http://localhost:5006/analytic_model" width="100%" height="1250" style="border: 1px solid #e2e8f0; border-radius: 0.75rem; min-height: 1180px; background: #ffffff;" title="The Universe on a Piece of Paper interactive plots">
    Start the local Bokeh server and refresh this page to load the interactive plots.
  </iframe>
</section>

### What you are seeing

- Halo mass function
- Stellar-to-halo mass relation
- Stellar mass function compared to observations
- Specific star formation rate trends
- Cosmic star-formation rate density history

The point is not brute-force complexity. It is that a carefully chosen analytic framework can already
capture broad, testable structure in the galaxy population.

### Source publication

This interactive model is based on:

Salcido, J., Bower, R. G., & Theuns, T. (2020), *How feedback shapes galaxies: an analytic model*,
*MNRAS*, **491**(4), 5083-5100. DOI: 10.1093/mnras/stz3156.

[View on NASA ADS](https://ui.adsabs.harvard.edu/abs/2020MNRAS.491.5083S)

