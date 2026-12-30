// Regression-test the shared filename rule with ESLint's TypeScript parser and real consumer config.
// Run npm test under each CI matrix entry; the consumer case runs in Flat Config mode.

import assert from 'node:assert/strict';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

import { ESLint, Linter } from 'eslint';
import parser from '@typescript-eslint/parser';
import agConfig from '../index.mjs';

const ruleId = 'ag/typescript-file-name';
const configType = process.env.TEST_CONFIG ?? 'flat';
const testDirectory = fileURLToPath(new URL('.', import.meta.url));
const filenameConfig = agConfig.find((config) => config.rules?.[ruleId]);

const cases = [
	['rejects direct default arrow exports in PascalCase files', 'WrongName.ts', 'export default (): number => 42;', ['utility']],
	['accepts direct default arrow exports in kebab-case files', 'right-name.ts', 'export default (): number => 42;', []],
	['rejects default exported value expressions in PascalCase files', 'WrongName.ts', 'export default { answer: 42 };', ['utility']],
	['rejects named utilities in PascalCase files', 'WrongName.ts', 'export function answer(): number { return 42; }', ['utility']],
	['accepts kebab-case utility test files', 'right-name.test.ts', 'export const answer = 42;', []],
	['rejects wrongly named type-only modules', 'WrongName.ts', 'export interface Value { value: number; }', ['utility']],
	['accepts kebab-case type-only modules', 'value-types.ts', 'export default interface Value { value: number; }', []],
	['accepts a barrel file', 'index.ts', 'export { Value } from "./value-types";', []],
	['rejects a wrongly named class file', 'Other.ts', 'export class Answer {}', ['entityName']],
	['accepts a matching class file', 'Answer.ts', 'export class Answer {}', []],
	['rejects a non-PascalCase class name', 'answer.ts', 'export class answer {}', ['className']],
	['rejects an anonymous class', 'answer.ts', 'export default class {}', ['anonymousClass']],
	['rejects multiple classes', 'Answer.ts', 'export class Answer {} class Other {}', ['multipleEntities', 'entityName']],
	['rejects wrong enum filenames', 'phase.ts', 'export enum Phase { Logic }', ['entityName']],
	['accepts matching enum filenames', 'Phase.ts', 'export enum Phase { Logic }', []],
	['rejects wrong as const object filenames', 'phase.ts', 'export const Phase = { Logic: 0 } as const;', ['entityName']],
	['accepts companion types and derived arrays with as const objects', 'Phase.ts', 'export const Phase = { Logic: 0 } as const; export type Phase = (typeof Phase)[keyof typeof Phase]; export const Order = [Phase.Logic] as const;', []],
	['rejects a second as const object', 'Phase.ts', 'export const Phase = { Logic: 0 } as const; export const Other = { View: 0 } as const;', ['multipleEntities', 'entityName']],
	['accepts utility-local objects', 'make-phase.ts', 'export function makePhase() { const Phase = { Logic: 0 } as const; return Phase; }', []],
	['excludes declaration files', 'GlobalTypes.d.ts', 'declare const answer: number;', []],
	['excludes TSX files', 'Component.tsx', 'export default (): number => 42;', []],
];

for (const [name, filename, code, expected] of cases) {
	test(`filename rule ${name}`, () => {
		assert.ok(filenameConfig, 'The shared flat preset must register the filename rule');
		const linter = new Linter({ configType: 'flat' });
		const messages = linter.verify(code, [
			{ files: ['**/*.{ts,tsx}'], languageOptions: { parser } },
			filenameConfig,
		], { filename });
		assert.ok(!messages.some(({ fatal }) => fatal), JSON.stringify(messages));
		assert.deepEqual(messages.filter((message) => message.ruleId === ruleId).map(({ messageId }) => messageId), expected);
	});
}

if (configType === 'flat') {
	test('the default consumer flat config reports the direct default arrow regression', async () => {
		const cwd = join(testDirectory, 'fixtures', 'flat');
		const eslint = new ESLint({ cwd, overrideConfigFile: 'eslint.config.mjs' });
		const results = await eslint.lintFiles(['src/WrongName.ts', 'src/right-name.ts']);
		assert.ok(!results.some(({ fatalErrorCount }) => fatalErrorCount), JSON.stringify(results));
		const [wrong, right] = results;
		assert.ok(wrong.filePath.endsWith('WrongName.ts'));
		assert.ok(right.filePath.endsWith('right-name.ts'));
		assert.deepEqual(wrong.messages.filter(({ ruleId: id }) => id === ruleId).map(({ messageId }) => messageId), ['utility']);
		assert.deepEqual(right.messages.filter(({ ruleId: id }) => id === ruleId).map(({ messageId }) => messageId), []);
	});
}
