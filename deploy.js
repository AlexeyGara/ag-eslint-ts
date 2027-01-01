// Build both ESLint inspectors and publish the resulting static site to gh-pages.
// Run npm run deploy only for a manual deployment from a release checkout.
import {execSync} from 'child_process';
import { copyFileSync, mkdirSync, writeFileSync } from 'fs';
import { join } from 'path';

const buildPath = `.eslint-config-inspector`;
const basePath = '/ag-eslint-ts/';
const deployWithDotFiles = '--dotfiles';

try {
	console.log(`\n--- Starting Build: '${buildPath}' ---`);
	execSync(`npm run inspect-eslint:build -- --base ${basePath}`, {stdio: 'inherit'});
	execSync(`npm run inspect-style:build -- --base ${basePath}style/`, {stdio: 'inherit'});
	for(const site of [buildPath, join(buildPath, 'style')]) {
		mkdirSync(join(site, 'rules'), { recursive: true });
		copyFileSync(join(site, 'index.html'), join(site, 'rules', 'index.html'));
	}
	console.log(`\n--- Build Finished. ---`);

	// Serve the generated _nuxt assets without Jekyll processing.
	writeFileSync(join(buildPath, '.nojekyll'), '');
	console.log('\n.nojekyll created');

	console.log(`\n--- Starting Deploy: 'gh-pages' -> '${buildPath}' ---`);
	execSync(`gh-pages -d ${buildPath} ${deployWithDotFiles}`, {stdio: 'inherit'});
	console.log('--- Successfully Deployed. ---');
}
catch(error) {
	console.error('--- Deployment failed! ---');
	console.error(error.message);

	process.exit(1);
}