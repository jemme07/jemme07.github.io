# Personal Academic Website

Static personal website built with Astro for fast GitHub Pages deployment.

## Stack

- Astro (static output)
- Content collections for markdown-based Explainers and Notes
- Vanilla CSS and lightweight inline JavaScript for theme and particle toggles

## Routes

- `/` Home
- `/research`
- `/explainers`
- `/f1`
- `/notes`
- `/about`

## Project Structure

```text
.
├── .github/workflows/deploy.yml
├── public/
├── src/
│   ├── components/
│   ├── content/
│   │   ├── explainers/
│   │   └── notes/
│   ├── data/
│   ├── layouts/
│   ├── pages/
│   ├── styles/
│   └── content.config.ts
├── astro.config.mjs
└── package.json
```

## Local Development

1. Install dependencies:

	```bash
	npm install
	```

2. Start local server:

	```bash
	npm run dev
	```

3. Build production output:

	```bash
	npm run build
	```

4. Preview built site:

	```bash
	npm run preview
	```

## Content Workflow

### Add a new explainer

1. Create a markdown file in `src/content/explainers/`.
2. Include frontmatter fields:

	```yaml
	---
	title: Your title
	description: One-sentence summary
	published: 2026-05-01
	draft: false
	tags:
	  - topic
	---
	```

3. Write content below frontmatter.
4. The entry appears automatically on `/explainers` and gets its own page at `/explainers/<slug>`.

### Add a new note

1. Create a markdown file in `src/content/notes/`.
2. Include frontmatter fields:

	```yaml
	---
	title: Your title
	description: One-sentence summary
	published: 2026-05-01
	draft: false
	---
	```

3. The entry appears automatically on `/notes` and gets its own page at `/notes/<slug>`.

## Editing Site Structure

- Navigation links: `src/data/navigation.ts`
- Site metadata and external links: `src/data/site.ts`
- Research themes and selected projects: `src/data/research.ts`
- Global design tokens and responsive rules: `src/styles/global.css`

## Accessibility and Performance Notes

- Semantic page structure and keyboard-focus styles
- Skip link for keyboard users
- System-aware dark/light mode with persisted preference
- Particle background is optional and can be disabled from the header
- Particle animation respects reduced-motion settings

## Deploying to GitHub Pages

This repository includes a Pages deployment workflow in `.github/workflows/deploy.yml`.

### One-time GitHub setup

1. Push the repository to GitHub.
2. In repository settings, open Pages.
3. Set source to GitHub Actions.

### Configuration

- Set `SITE_URL` in repository variables/secrets if you want a canonical URL.
- `astro.config.mjs` derives a project-site base path from `GITHUB_REPOSITORY` during CI.

While the site is still in draft, deployment is manual only.
Use the `Deploy Astro site to GitHub Pages` workflow from the Actions tab when you want to publish a preview.
