// Opt-in AG-style formatting for standalone ESLint or after the shared preset.
// Import this array from @alexey-gara/ag-eslint-ts/code-style and run eslint --fix.
import stylistic from '@stylistic/eslint-plugin';
import parser from '@typescript-eslint/parser';
import blocks from './style/blocks.mjs';
import columns from './style/columns.mjs';
import imports from './style/imports.mjs';
import markers, { formatterTags } from './style/markers.mjs';
import wrapping from './style/wrapping.mjs';

const typescript = '**/*.{ts,tsx,mts,cts}';
const javascript = '**/*.{js,jsx,mjs,cjs}';
const files = [typescript, javascript];
const plugin = {
	meta: { name: 'ag-style' },
	rules: { blocks, columns, imports, wrapping, 'formatter-tags': formatterTags },
};

const spacing = {
	'@stylistic/keyword-spacing': ['error', {
		overrides: Object.fromEntries(['if', 'while', 'for', 'switch'].map(
			word => [word, { after: false }],
		)),
	}],
	'@stylistic/space-before-function-paren': ['error', {
		named: 'never', anonymous: 'always', asyncArrow: 'always', catch: 'never',
	}],
	'@stylistic/space-before-blocks': 'error',
	'@stylistic/space-in-parens': ['error', 'never'],
	'@stylistic/function-call-spacing': ['error', 'never'],
	'@stylistic/array-bracket-spacing': ['error', 'never'],
	'@stylistic/computed-property-spacing': ['error', 'never'],
	'@stylistic/block-spacing': ['error', 'always'],
	'@stylistic/comma-spacing': ['error', { before: false, after: true }],
	'@stylistic/comma-style': ['error', 'last'],
	'@stylistic/semi-spacing': ['error', { before: false, after: true }],
	'@stylistic/space-infix-ops': 'error',
	'@stylistic/space-unary-ops': 'error',
	'@stylistic/arrow-spacing': 'error',
	'@stylistic/generator-star-spacing': ['error', 'after'],
	'@stylistic/yield-star-spacing': ['error', 'after'],
	'@stylistic/rest-spread-spacing': ['error', 'never'],
	'@stylistic/template-curly-spacing': ['error', 'never'],
	'@stylistic/jsx-curly-spacing': ['error', { when: 'never', children: true }],
	'@stylistic/jsx-equals-spacing': ['error', 'never'],
	'@stylistic/jsx-tag-spacing': ['error', { beforeSelfClosing: 'always', beforeClosing: 'never' }],
};

function layout(ts) {
	return {
		'@stylistic/object-curly-spacing': ['error', ts ? 'always' : 'never'],
		'@stylistic/curly-newline': ['error', ts ? {
			multiline: true, consistent: true,
			FunctionDeclaration: { minElements: 1 }, FunctionExpression: { minElements: 1 },
			ClassBody: { minElements: 1 },
		} : { minElements: 1 }],
		'@stylistic/object-curly-newline': ['error', {
			ObjectExpression: { multiline: true, consistent: true },
			ObjectPattern: { multiline: true, consistent: true },
			ImportDeclaration: { multiline: true, consistent: true },
			ExportDeclaration: { multiline: true, consistent: true },
			TSInterfaceBody: { minProperties: 1 },
			TSTypeLiteral: { multiline: true, consistent: true },
			TSEnumBody: { multiline: true, consistent: true },
		}],
		'@stylistic/key-spacing': ['error', {
			...(ts ? { align: 'value' } : {}),
			ignoredNodes: ['ClassBody', 'TSTypeLiteral', 'TSInterfaceBody'],
		}],
		'@stylistic/no-multiple-empty-lines': ['error', { max: ts ? 1 : 2, maxBOF: 0, maxEOF: 0 }],
		'@stylistic/indent': ['error', 'tab', {
			SwitchCase: 1, MemberExpression: 0, flatTernaryExpressions: true,
		}],
	};
}

export default [
	{
		name: 'AG-style / TypeScript parser',
		files: [typescript],
		languageOptions: { parser },
	},
	{
		name: 'AG-style / formatting ownership',
		files,
		rules: { 'prettier/prettier': 'off' },
	},
	{
		name: 'AG-style / shared layout',
		files,
		ignores: ['**/main.ts'],
		plugins: { '@stylistic': stylistic, 'ag-style': plugin },
		processor: markers,
		languageOptions: { parserOptions: { ecmaFeatures: { jsx: true } } },
		rules: {
			...spacing,
			'@stylistic/max-len': ['warn', {
				code: 120, tabWidth: 4, ignoreComments: true, ignoreUrls: true,
				ignoreStrings: true, ignoreTemplateLiterals: true, ignoreRegExpLiterals: true,
			}],
			'@stylistic/no-multi-spaces': ['error', { ignoreEOLComments: true }],
			'@stylistic/no-whitespace-before-property': 'error',
			'@stylistic/switch-colon-spacing': 'error',
			'@stylistic/linebreak-style': ['error', 'unix'],
			'@stylistic/no-trailing-spaces': 'error',
			'@stylistic/object-property-newline': ['error', { allowAllPropertiesOnSameLine: true }],
			'@stylistic/dot-location': ['error', 'property'],
			'@stylistic/operator-linebreak': ['error', 'after', {
				overrides: { '=': 'ignore', '|': 'ignore', '&': 'ignore' },
			}],
			'@stylistic/padding-line-between-statements': ['error',
				{ blankLine: 'always', prev: 'import', next: '*' },
				{ blankLine: 'any', prev: 'import', next: 'import' },
				{ blankLine: 'always', prev: ['class', 'function'], next: '*' },
				{ blankLine: 'always', prev: '*', next: ['class', 'function'] },
			],
			'@stylistic/lines-between-class-members': ['error', {
				enforce: [
					{ blankLine: 'always', prev: 'method', next: '*' },
					{ blankLine: 'always', prev: '*', next: 'method' },
				],
			}],
			'ag-style/formatter-tags': 'error',
			'ag-style/imports': 'error',
			'ag-style/blocks': 'error',
			'ag-style/columns': 'error',
			'ag-style/wrapping': 'error',
		},
	},
	{
		name: 'AG-style / TypeScript',
		files: [typescript],
		ignores: ['**/main.ts'],
		rules: {
			...layout(true),
			curly: ['error', 'all'],
			'@stylistic/type-generic-spacing': 'error',
			'@stylistic/type-annotation-spacing': ['error', { overrides: { colon: { before: false, after: false } } }],
		},
	},
	{
		name: 'AG-style / JavaScript',
		files: [javascript],
		rules: layout(false),
	},
];
