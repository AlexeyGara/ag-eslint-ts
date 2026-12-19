import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

import { ESLint } from 'eslint';

const configType = process.env.TEST_CONFIG ?? 'flat';
assert.ok(['flat', 'legacy'].includes(configType), `Unknown TEST_CONFIG: ${configType}`);

const testDirectory = fileURLToPath(new URL('.', import.meta.url));
const consumerDirectory = join(testDirectory, 'fixtures', configType);
const eslint = new ESLint({
	cwd: consumerDirectory,
	...(configType === 'flat' ? { overrideConfigFile: 'eslint.config.mjs' } : {}),
});

const ruleCases = [
	{ name: 'semicolon required', ruleId: 'semi', code: 'const missingSemi = 1' },
	{
		name: 'multiline TypeScript member delimiters',
		ruleId: '@stylistic/ts/member-delimiter-style',
		code: [
			'interface DelimiterExample {',
			'  first: string,',
			'  second: number,',
			'}',
		].join('\n'),
	},
	{ name: 'variable naming convention', ruleId: '@typescript-eslint/naming-convention', code: 'const bad_name = 1;' },
	{
		name: 'type-only import syntax',
		ruleId: '@typescript-eslint/consistent-type-imports',
		code: [
			"import { TypeFlags } from 'typescript';",
			'export type TypeFlagsAlias = TypeFlags;',
		].join('\n'),
	},
	{
		name: 'exported function boundary types',
		ruleId: '@typescript-eslint/explicit-module-boundary-types',
		code: 'export function getLabel(value: string) { return value; }',
	},
	{
		name: 'function return type',
		ruleId: '@typescript-eslint/explicit-function-return-type',
		code: 'function calculate() { return 1; }',
	},
	{ name: 'unused variable', ruleId: '@typescript-eslint/no-unused-vars', code: 'const unusedValue = 1;' },
	{
		name: 'explicit public member modifier',
		ruleId: '@typescript-eslint/explicit-member-accessibility',
		code: 'class PublicMemberExample { public run(): void {} }',
	},
	{
		name: 'enum syntax restriction',
		ruleId: 'no-restricted-syntax',
		code: 'enum DeprecatedStatus { Ready }',
	},
	{
		name: 'interface accessor signature restriction',
		ruleId: 'no-restricted-syntax',
		code: ['interface AccessorExample {', '  get value(): string;', '}'].join('\n'),
	},
	{
		name: 'promise-returning callback',
		ruleId: '@typescript-eslint/no-misused-promises',
		code: '[1].forEach(async (value): Promise<void> => { await Promise.resolve(value); });',
	},
	{
		name: 'unhandled promise',
		ruleId: '@typescript-eslint/no-floating-promises',
		code: 'Promise.resolve(42);',
	},
	{ name: 'native prototype extension', ruleId: 'no-extend-native', code: 'String.prototype.customMethod = function () {};' },
	{ name: 'undefined initializer', ruleId: 'no-undef-init', code: 'let initializedValue = undefined;' },
	{ name: 'undefined global', ruleId: 'no-undefined', code: 'const explicitUndefined = undefined;' },
	{
		name: 'unnecessary parentheses',
		ruleId: 'no-extra-parens',
		code: 'const unnecessaryParens = (42);',
	},
];

test(`covers every non-architecture rule in ${configType}`, () => {
	const configuredRules = JSON.parse(readFileSync(join(testDirectory, '..', '.eslint-rules.json'), 'utf8'));
	const coveredRules = new Set(ruleCases.map(({ ruleId }) => ruleId));
	const uncoveredRules = Object.keys(configuredRules).filter((ruleId) => !coveredRules.has(ruleId));
	const unexpectedRules = [...coveredRules].filter((ruleId) => !(ruleId in configuredRules));

	assert.deepEqual(uncoveredRules, [], `Missing rule cases: ${uncoveredRules.join(', ')}`);
	assert.deepEqual(unexpectedRules, [], `Cases do not map to configured rules: ${unexpectedRules.join(', ')}`);
});

for (const { name, ruleId, code } of ruleCases) {
	test(`${configType} reports ${ruleId} (${name})`, async () => {
		const results = await eslint.lintText(code, {
			filePath: join(consumerDirectory, 'index.ts'),
		});
		const messages = results.flatMap((result) => result.messages);

		assert.ok(
			messages.some((message) => message.ruleId === ruleId),
			`Expected ${ruleId} for ${name} in ${configType}`,
		);
	});
}
