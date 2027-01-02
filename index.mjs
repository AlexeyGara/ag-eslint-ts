import esLintTS from "typescript-eslint";
import stylistic from '@stylistic/eslint-plugin';
import importPlugin from 'eslint-plugin-import';
import prettierRecommended from 'eslint-plugin-prettier/recommended';
import typescriptFileName from './rules/typescript-file-name.mjs';

import { createRequire } from 'module';
const loadRules = createRequire(import.meta.url);
const rules = {
	...loadRules('./.eslint-rules.json'),
	...loadRules('./architecture-rules.json'),
};

export default esLintTS.config(
	{
		name: "ag-eslint config",
		extends: [
			...esLintTS.configs.recommended,
			prettierRecommended,
		],
		files: [
			"**/*.{ts,tsx}"
		],
		ignores: [
			"dist",
			"build/",
			"temp/",
			//"src/_global-init_",
			"node_modules/",
			"vite.config.ts"
		],
		languageOptions: {
			ecmaVersion: "latest",
			sourceType: "module",
			parserOptions: {
				projectService: true,
			},
		},
		plugins: {
			'import': importPlugin,
			'@stylistic': stylistic,
		},
		settings: {
			'import/resolver': {
				typescript: {
					alwaysTryTypes: true,
					project: './tsconfig.json',
				},
			},
		},
		rules
	},
	{
		name: "ag-eslint TypeScript file naming",
		files: ["**/*.{ts,mts,cts}"],
		ignores: [
			"**/*.d.{ts,mts,cts}", "**/*.config.{ts,mts,cts}",
			"**/dist/**", "**/build/**", "**/temp/**", "**/node_modules/**",
		],
		languageOptions: { parser: esLintTS.parser },
		plugins: {
			ag: {
				meta: { name: "@alexey-gara/ag-eslint-ts" },
				rules: { "typescript-file-name": typescriptFileName },
			},
		},
		rules: { "ag/typescript-file-name": "error" },
	},
);
