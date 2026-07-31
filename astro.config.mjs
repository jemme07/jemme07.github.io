// @ts-check
import { defineConfig } from 'astro/config';

const [repositoryOwner = '', repositoryName = ''] = process.env.GITHUB_REPOSITORY?.split('/') ?? [];
const isUserSite = repositoryName.endsWith('.github.io');
const defaultSite = repositoryOwner && repositoryName
	? `https://${repositoryOwner}.github.io${isUserSite ? '' : `/${repositoryName}`}`
	: 'http://localhost:4321';

// https://astro.build/config
export default defineConfig({
	output: 'static',
	site: process.env.SITE_URL ?? defaultSite,
	base: process.env.BASE_PATH ?? (isUserSite || repositoryName.length === 0 ? '/' : `/${repositoryName}`),
});
