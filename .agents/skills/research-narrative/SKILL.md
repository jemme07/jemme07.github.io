---
name: research-narrative
description: >-
  Synthesise academic research papers (single paper or collection) into polished website narratives,
  homepage highlight pillars, publication entries, and deep-dive research pages. Use when: adding a new
  paper, updating the research section from LaTeX/PDF/txt drafts, creating homepage pillars, or formatting
  citations and BibTeX for the website.
argument-hint: "Path to paper file/folder (e.g., 'dev/Fine Tuning/' or PDF), and target mode or page"
---

# Research Narrative & Paper Integration Skill

Transform complex academic research papers (LaTeX source, PDF, or text drafts) into cohesive, engaging, and scientifically authoritative web content across Dr. Jaime Salcido's website.

Rather than producing dry paper-by-paper summaries or marketing blurbs, this skill crafts **scientific narratives** that emphasize physical intuition, methodology, mechanisms, and broader implications.

---

## Capabilities & Output Modes

Depending on user intent and inputs, this skill can produce any (or all) of the following:

1. **Research Section (`<article class="research-section">`)**: For insertion into [`src/pages/research/index.astro`](file:///Users/jaimesalcido/my_website/src/pages/research/index.astro).
2. **Homepage Pillar (`<article class="home-pillar">`)**: High-impact highlight card for the front page [`src/pages/index.astro`](file:///Users/jaimesalcido/my_website/src/pages/index.astro).
3. **Publication Record (`Paper` entry)**: Formatted TypeScript entry for [`src/pages/publications.astro`](file:///Users/jaimesalcido/my_website/src/pages/publications.astro).
4. **Dedicated Deep-Dive Page**: Full Astro page (`src/pages/research/<slug>.astro`) following the format of `tsz.astro`, `flamingo.astro`, or `gws.astro`.
5. **BibTeX & Citation Record**: Clean BibTeX entry matching `dev/export-bibtex.bib`.

---

## Step-by-Step Procedure

### 1. Ingest & Analyze the Paper(s)

- **Locate sources**: Search the target folder or file path (e.g. `dev/Fine Tuning/`, `dev/FLAMINGO/`, or direct `.pdf` / `.tex` / `.txt` files).
- **Extract core science**:
  - Title, authors, affiliations, publication year, journal, volume, page numbers.
  - The central puzzle or motivating scientific question.
  - The methodology (simulation suites like EAGLE/FLAMINGO, semi-analytic models, emulators, observational cross-correlations).
  - The physical mechanisms discovered (not just raw numbers, but *why* they happen).
  - The broader significance to cosmology, astrophysics, or cross-disciplinary modeling (e.g. F1).
- **Resolve citation metadata**: Check `dev/export-bibtex.bib`, arXiv API, or publisher DOI (`doi.org/10.1093/...`). Never fabricate DOIs or arXiv identifiers.

### 2. Identify the Narrative Arc

Structure the narrative around the intellectual journey rather than the publication itself:
- **The Hook / Motivating Question:** What fundamental question about the Universe was being investigated?
- **The Approach:** What unique tool (hydrodynamical simulations, Gaussian process emulators, analytic efficiency laws) unlocked the problem?
- **The Physical Mechanism:** Explain *how* and *why* the result occurs (e.g., why AGN feedback boosts large-scale tSZ while suppressing cosmic shear; why late-time star formation is throttled by black holes rather than dark energy).
- **The Discovery & Impact:** How does this change our understanding or inform upcoming surveys/missions (Planck, DESI, Euclid, LISA, Rubin)?

---

## Output Formats & Templates

### Mode A: Research Section (`src/pages/research/index.astro`)

```html
<article id="[topic-slug]" class="research-section">
  <p class="section-kicker">[Category, e.g. "Foundations" | "Flagship simulations"]</p>
  <h2>[Descriptive, scientifically rigorous title]</h2>
  <p>
    [Motivating puzzle and opening context — why this problem matters.]
  </p>
  <p>
    [Methodology and physical mechanisms discovered — explain the physical intuition.]
    (<a href="https://doi.org/10.1093/mnras/[id]" target="_blank" rel="noreferrer">Author et al. YYYY, MNRAS VVV, PPP</a>).
  </p>
  <p>
    [Significance, implications, and connection to broader research.]
  </p>
  <p><a href="/research/[topic-slug]">Full [topic] analysis →</a></p>
</article>
```

### Mode B: Homepage Pillar (`src/pages/index.astro`)

```html
<article class="home-pillar">
  <img src="/images/research-[slug].svg" alt="" loading="lazy" />
  <div class="home-pillar-copy">
    <p class="home-pillar-number">[Latest | 01 | 02...]</p>
    <h2>[Punchy, accessible title]</h2>
    <p>
      [2–3 sentence high-impact summary highlighting the core question, method, and key discovery.]
    </p>
    <p><a href="/research/[slug]">[Call to action, e.g. "Explore the habitability analysis →"]</a></p>
  </div>
</article>
```

### Mode C: Publication Entry (`src/pages/publications.astro`)

```typescript
{
  authors: 'Author, A. B., Salcido, J., et al.',
  year: 2026,
  title: 'Full paper title as published',
  journal: 'Monthly Notices of the Royal Astronomical Society, Volume 552, Issue 3, Pages 3352–3366',
  arxiv: '2610.07450',
  isFirstAuthor: false, // true if Jaime is first author
},
```

---

## Tone & Writing Rules

- **Authoritative & Engaging:** Speaks as a computational physicist explaining research to an intelligent, scientifically literate audience.
- **Explain the Mechanism, Not Just the Fact:**
  - *Bad:* "We modelled habitability and found early galaxies are dangerous."
  - *Good:* "Early-universe, high-star-formation-rate galaxies are the most hazardous: dense stellar nurseries experience frequent core-collapse supernovae and intense quasar radiation, whereas mature disc galaxies like the Milky Way provide quiescent epochs with sufficient metallicity for rocky planet formation."
- **Avoid Academic Clichés & Fluff:**
  - Avoid: *"In this paper, we present..."*, *"groundbreaking"*, *"novel framework"*, bulleted lists of dry numbers.
  - Use active, direct verbs: *"We traced"*, *"By cross-correlating"*, *"The simulations reveal"*.
- **Proper Math & Units:** Use standard notation ($z \sim 1\text{–}2$, $\Lambda$, $S_8$, $M_\odot$, $\text{Gpc}$).

---

## Progressive References

For detailed project data structures and site styling conventions, consult:
- [Site Integration Guide](./references/site-integration.md)
- [Scientific Writing Style](./references/scientific-style.md)

