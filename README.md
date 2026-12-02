# Dr Jaime Salcido: Personal Website

Static personal website built with Astro and hosted on GitHub Pages at **https://jemme07.github.io/**.

## Stack

- **Astro** (static output with View Transitions)
- **astro:assets** for responsive WebP image optimisation
- **Vanilla CSS** (`src/styles/global.css`) with dark/light theme support and optional particle background
- **Plotly** interactive dynamical model embedded on `/research/analytic-model`

## Routes

- `/`: Home
- `/f1`: Formula 1 & Applied ML
- `/research`: Computational cosmology, surrogate modelling & inference overview
  - `/research/spk`: ANTILLES & SP(k) baryonic power spectrum emulator
  - `/research/flamingo`: The FLAMINGO simulation suite
  - `/research/tsz`: Cosmic thermal history from tSZ cross-correlations
  - `/research/analytic-model`: The Universe on a Piece of Paper (interactive model)
  - `/research/gws`: Gravitational waves from supermassive black-hole mergers (LISA)
- `/publications`: Filterable publication list with BibTeX export
- `/outreach`: Exhibitions, documentaries, and press coverage
- `/cv`: Curriculum vitae, experience timeline, education, and technical stack
- `/about`: Conferences, public events, music, sport, and family

## Project Structure

```text
.
├── .github/workflows/deploy.yml   # GitHub Pages CI/CD workflow
├── apps/analytic-universe/        # Reference datasets for the interactive galaxy model
├── public/                        # Static fonts, videos, and SVG assets
├── scripts/build_plotly_data.mjs  # Data builder for the interactive galaxy model
├── src/
│   ├── assets/images/             # Optimised raster images
│   ├── components/                # Header, Footer, ParticleField, PlotlyAnalyticEmbed
│   ├── data/                      # Navigation, research metadata, and site configuration
│   ├── layouts/                   # BaseLayout shell
│   ├── pages/                     # Astro routes
│   └── styles/global.css          # Global theme tokens and responsive layout rules
├── astro.config.mjs
└── package.json
```

## Local Development

1. Install dependencies:

   ```bash
   npm install
   ```

2. Start the local dev server:

   ```bash
   npm run dev
   ```

3. Type-check Astro and TypeScript files:

   ```bash
   npm run check
   ```

4. Build production output (into `dist/`):

   ```bash
   npm run build
   ```

5. Preview the production build locally:

   ```bash
   npm run preview
   ```

6. Regenerate interactive galaxy model data (if `apps/analytic-universe/data/` changes):

   ```bash
   npm run analytic:data
   ```

## Deployment

Pushes to `main` automatically build and deploy the static site to **https://jemme07.github.io/** via [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml). Manual triggers are also available via `workflow_dispatch` in the GitHub Actions tab.
