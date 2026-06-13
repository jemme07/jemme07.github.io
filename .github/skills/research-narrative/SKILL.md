---
name: research-narrative
description: "Synthesise research papers into a cohesive website narrative section. Use when: writing research page content from papers, creating website sections from academic work, turning LaTeX papers into web narratives, generating research programme descriptions."
argument-hint: "Path to folder containing papers (LaTeX/txt), and optionally the target page file"
---

# Research Narrative Generator

## Purpose

Read a collection of related research papers and produce a single, cohesive website section that tells the scientific story behind them — not a paper-by-paper summary, but a research narrative explaining the programme of work.

## When to Use

- Turning a folder of papers (LaTeX `.tex`, `.bbl`, or `.txt`) into a website research section
- Writing new `<article>` blocks for the research pages
- Updating existing research sections with new papers

## Inputs

1. **Paper source folder** — a directory containing the papers (e.g. `dev/Fine Tuning/`)
2. **Target page** (optional) — the `.astro` page where the section will be inserted (e.g. `src/pages/research/index.astro`)
3. **BibTeX file** (optional, default: `dev/export-bibtex.bib`) — master bibliography with DOIs, arXiv eprint IDs, journal references, and author lists. Use this to resolve citation links rather than guessing.

## Procedure

### Step 1: Read and Understand the Papers

- **Recursively** search the source folder and all subdirectories for paper files (`.tex`, `.txt`, `.bbl`).
- Extract: titles, authors, abstracts, key results, methodology, and conclusions.
- Identify the **central scientific theme** connecting all papers.
- Note the chronological and intellectual progression of the work.
- **Look up citation metadata** in the BibTeX file (`dev/export-bibtex.bib`) to get correct DOIs, arXiv eprint IDs, journal names, volumes, and page numbers for inline links. Match papers by author surname + year, or by title keywords.

### Step 2: Identify the Scientific Story

Before writing, answer these questions internally:

1. What question or puzzle motivated this programme of work?
2. What approach or methodology was used?
3. What were the key discoveries or insights?
4. Why does it matter — what did we learn about the universe?
5. How do the papers build on each other?

Do **not** organise around individual papers. Organise around the scientific journey:
- The motivating question
- The approach and tools
- What was discovered
- Why it matters

### Step 3: Write the Narrative

Produce HTML suitable for an `<article class="research-section">` block matching the site's existing style.

**Structure:**
```html
<article class="research-section">
  <p class="section-kicker">[Short theme label]</p>
  <h2>[Descriptive-scientific heading matching existing site style]</h2>
  <p>[Opening: the motivating question or puzzle — set the scene, explain WHY this matters]</p>
  <p>[Context/approach: what tools or methods were used, and the key insight of the approach]</p>
  <p>[Results: what was discovered — explain the physics, not just the conclusion. Help the reader understand the mechanism]</p>
  <p>[Extension/depth: further developments, additional dimensions of the work, or how the story evolved]</p>
  <p>[Significance: what this means for the field, open questions, or forward-looking connections]</p>
</article>
```

Use 4–6 paragraphs as needed. Do NOT compress complex science into terse summaries — give the reader enough context to understand WHY a result is interesting, not just WHAT the result is.

**Tone and Style:**
- Professional and authoritative
- Clear, concise, and engaging
- Thoughtful rather than promotional
- Scientifically accurate without being overly technical
- Personal where appropriate (use first-person plural: "we")
- Sounds like a researcher explaining their work to an intelligent, scientifically literate audience

**Avoid sounding like:**
- A grant application
- A journal abstract
- A literature review
- A paper-by-paper summary
- Marketing material

**Avoid:**
- Exaggerated or dramatic language ("groundbreaking", "revolutionary")
- Formulaic academic phrasing ("In this work, we present...")
- Bullet-point lists of results
- Exhaustive methodological detail
- Over-compressed summaries that lose the interesting physics (e.g. "we modelled X and found Y" with no explanation of why Y is surprising or how the mechanism works)
- Treating results as self-evidently interesting — always explain to the reader why they should care

**Do:**
- Lead with the scientific question, not the publication
- Weave results from multiple papers into a single thread
- Include inline citation links. Prefer journal DOI links when available; fall back to arXiv:
  - Journal: `<a href="https://doi.org/10.1093/mnras/XXXXX" target="_blank" rel="noreferrer">Author et al. YYYY, MNRAS VVV, PPP</a>`
  - arXiv fallback: `<a href="https://arxiv.org/abs/XXXX.XXXXX" target="_blank" rel="noreferrer">Author et al. YYYY</a>`
  - Resolve DOI/eprint from the BibTeX file fields: `doi`, `eprint`. Do NOT fabricate links.
- End with forward-looking significance or connection to broader work
- Aim for 4–6 paragraphs, roughly 300–500 words total
- Each paragraph should carry a distinct idea — do not cram multiple findings into one sentence
- When describing a result, explain the physical intuition behind it (e.g. don't just say "galaxy formation is insensitive to Λ" — explain WHY: the star formation peak occurs before dark energy matters)
- Make the science accessible to a scientifically literate reader who may not be a specialist in this subfield
- Use concrete numbers and physical scales where they aid understanding (e.g. "3.5 billion years after the Big Bang", "a tenfold increase")

### Step 4: Insert into the Website

- If a target page is specified, identify the correct insertion point by examining existing `<article>` blocks.
- Match the existing HTML structure, class names, and indentation.
- If no target is specified, output the HTML block for the user to place manually.

### Step 5: Verify

- Re-read the output and check it does NOT read as individual paper summaries.
- Confirm all arXiv links are real (use IDs from the papers themselves).
- Check the tone: would this sound natural spoken aloud by the researcher?
- Ensure the section integrates with the surrounding page content.

## Example Output

```html
<article class="research-section">
  <p class="section-kicker">Foundations</p>
  <h2>The fine-tuning of the Universe</h2>
  <p>
    A striking feature of our Universe is how hospitable it is to complexity. The cosmological
    constant is small enough to permit galaxies to form, yet its observed value is far smaller
    than quantum field theory would predict. We asked a simple but far-reaching question: if the
    cosmological constant were different, would galaxies — and observers — still emerge?
  </p>
  <p>
    Using the EAGLE hydrodynamical simulations, we ran universes forward with values of Λ
    ranging from zero to three hundred times the observed value. The answer surprised us:
    galaxy formation is remarkably insensitive to dark energy...
  </p>
</article>
```

## Notes

- Papers may be in LaTeX format — parse past preambles to find `\title`, `\begin{abstract}`, `\section{Introduction}`, and `\section{Conclusions}`.
- For `.bbl` files, extract reference metadata but focus on the paper's own content.
- The website uses Astro (`.astro` files) with standard HTML in the template section.
