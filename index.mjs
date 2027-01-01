import esLintTS from "typescript-eslint";
import stylistic from '@stylistic/eslint-plugin';
import importPlugin from 'eslint-plugin-import';
import prettierRecommended from 'eslint-plugin-prettier/recommended';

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
);
