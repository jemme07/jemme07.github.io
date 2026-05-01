// @ts-check
import { defineConfig } from 'astro/config';

const repositoryName = process.env.GITHUB_REPOSITORY?.split('/')[1] ?? '';
const isUserSite = repositoryName.endsWith('.github.io');

// https://astro.build/config
export default defineConfig({
	output: 'static',
	site: process.env.SITE_URL ?? 'https://example.github.io',
	base: process.env.BASE_PATH ?? (isUserSite || repositoryName.length === 0 ? '/' : `/${repositoryName}`),
});
