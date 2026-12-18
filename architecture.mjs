import importPlugin from 'eslint-plugin-import';

import { createRequire } from 'node:module';
const rules = createRequire(import.meta.url)('./architecture-rules.json');

export default {
	name: 'ag-eslint architecture restrictions',
	files: ['**/*.{ts,tsx}'],
	plugins: {
		import: importPlugin,
	},
	rules,
};
