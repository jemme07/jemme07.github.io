# Site Integration Guide for Research Content

This document details where research content connects across the Astro site codebase.

## 1. Homepage Highlights (`src/pages/index.astro`)
- Highlights live inside `<section class="home-research" aria-label="Research areas">`.
- Each pillar uses `.home-pillar` layout:
  - SVG image (`/images/research-[name].svg`)
  - Pillar number label (`.home-pillar-number`): "Latest", "01", "02", etc.
  - Heading (`<h2>`)
  - Paragraph summary ($\sim 40\text{–}60$ words)
  - Action link (`<p><a href="/research/[target]">Read more →</a></p>`)

## 2. Research Index (`src/pages/research/index.astro`)
- Quick navigation pills at top: `<div class="topic-pills">`. Must add an anchor link `<a href="#[slug]">[Topic]</a>`.
- Stack of articles inside `<section class="research-stack">`.
- Each article has `id="[slug]"` matching the topic pill.

## 3. Publications Page (`src/pages/publications.astro`)
- Papers are defined in the `papers: Paper[]` array at top of file.
- The list is ordered chronologically by year (descending).
- First-author papers receive custom visual accenting automatically when `isFirstAuthor: true`.

## 4. Deep-Dive Pages (`src/pages/research/[slug].astro`)
- Dedicated full-length article pages:
  - `flamingo.astro`
  - `spk.astro`
  - `tsz.astro`
  - `gws.astro`
  - `analytic-model.astro`
- Each deep-dive wraps inside `<BaseLayout title="..." description="...">` with `<article class="prose prose-wide">`.
- Features include:
  - `.section-kicker`
  - Full narrative sections with subheadings (`<h2>`)
  - Inline equations and LaTeX math
  - Direct links to data releases, code repos, and publications

