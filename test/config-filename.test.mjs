// Regression-test the shared filename rule with ESLint's TypeScript parser and real consumer config.
// Run npm test to check in-memory modules and lint the flat consumer fixture without edits.

import assert from 'node:assert/strict';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

import { ESLint, Linter } from 'eslint';
import parser from '@typescript-eslint/parser';
import agConfig from '../index.mjs';
import codeStyle from '../code-style.mjs';

const ruleId = 'ag/typescript-file-name';
const testDirectory = fileURLToPath(new URL('.', import.meta.url));
const filenameConfig = agConfig.find((config) => config.rules?.[ruleId]);

const phase = 'export const Phase = { Logic: 0 } as const; ';
const phaseType = 'export type Phase = (typeof Phase)[keyof typeof Phase]; ';

const cases = [
	['counts separately forwarded imports', 'Game.ts', 'import { x } from "./x"; export { x }; export class Game {}', ['unrelatedExport']],
	['counts forwarded default imports', 'Game.ts', 'import x from "./x"; export default x; export class Game {}', ['unrelatedExport']],
	['keeps metadata secondary even when its name matches the file', 'Labels.ts',
		phase + 'export const Labels = { [Phase.Logic]: "Logic" } as const;', ['entityName']],
	['accepts typed arrays that also read a value', 'Phase.ts',
		phase + phaseType + 'export const order: Phase[] = [Phase.Logic];', []],
	['rejects mere type arguments inside array elements', 'Phase.ts',
		phase + 'export const order = [get<typeof Phase>()];', ['unrelatedExport']],
	['accepts private helpers before and after the main class', 'Player.ts',
		'class Local {} const cache = {} as const; export class Player {} let count = 0; function helper() {} interface Options {}', []],
	['accepts private classes in a utility module', 'create-game.ts', 'class Helper {} export function createGame() { return new Helper(); }', []],
	['accepts a separate class export', 'Player.ts', 'class Player {} class Local {} export { Player };', []],
	['accepts a named default class', 'Player.ts', 'export default class Player {}', []],
	['accepts a separate default class export', 'Player.ts', 'class Player {} export default Player;', []],
	['uses the binding name for a class expression', 'Player.ts', 'export const Player = class InternalPlayer {};', []],
	['accepts a class named by its variable', 'Player.ts', 'export const Player = class {};', []],
	['recognizes early renamed exports', 'Player.ts', 'export { Player as Hero }; class Player {}', []],
	['rejects another class exported later', 'Player.ts', 'class Helper {} export class Player {} export { Helper as Enemy };', ['multipleEntities']],
	['rejects a public helper function', 'Player.ts', 'export class Player {} export function helper() {}', ['unrelatedExport']],
	['rejects separate function exports', 'Player.ts', 'export class Player {} function helper() {} export { helper };', ['unrelatedExport']],
	['rejects extra exported types alongside classes', 'Player.ts', 'export class Player {} export interface Options {}', ['unrelatedExport']],
	['rejects extra re-exports alongside classes', 'Player.ts', 'export class Player {} export { x } from "./x";', ['unrelatedExport']],
	['rejects additional default values', 'Player.ts', 'export class Player {} export default () => 1;', ['unrelatedExport']],
	['allows nested named classes', 'Game.ts', 'export class Game { run() { class Local {} return Local; } }', []],
	['allows named class factories', 'create-player.ts', 'export function make() { return class Player {}; }', []],
	['rejects anonymous classes in factories', 'create-player.ts', 'export function make() { return class {}; }', ['anonymousClass']],
	['rejects anonymous classes returned by arrows', 'create-player.ts', 'export const make = () => class {};', ['anonymousClass']],
	['requires a named default const object', 'Color.ts', 'export default { red: 1 } as const;', ['anonymousObject']],
	['accepts uppercase acronyms', 'URLParser.ts', 'export class URLParser {}', []],
	['accepts digits and acronyms', 'Matrix2D.ts', 'export class Matrix2D {}', []],
	['accepts PascalCase default options', 'DefaultOptions.ts', 'export const DefaultOptions = { width: 100 } as const;', []],
	['requires PascalCase for const objects', 'defaultOptions.ts', 'export const defaultOptions = { width: 100 } as const;', ['pascalCase']],
	['rejects constant case for const objects', 'DEFAULT_OPTIONS.ts', 'export const DEFAULT_OPTIONS = { width: 100 } as const;', ['pascalCase']],
	['requires PascalCase for enums', 'phase.ts', 'export enum phase { Logic }', ['pascalCase']],
	['accepts enum order arrays', 'Phase.ts', 'export enum Phase { Logic } export const order = [Phase.Logic];', []],
	['accepts private helper declarations in entity modules', 'Phase.ts',
		phase + 'const Options = {} as const; const a = [0]; let count = 1; function f() {} class Cache {}', []],
	['accepts a companion type, metadata and satisfies', 'Phase.ts', phase + phaseType +
		'export const Labels = { [Phase.Logic]: "logic" } as const satisfies Record<Phase, string>;', []],
	['accepts the companion regardless of name and export syntax', 'Phase.ts',
		'const Phase = { Logic: 0 } as const; const list = [Phase.Logic]; export { list, Phase };', []],
	['accepts computed keys and values', 'Phase.ts', phase + 'export const keys = Object.keys(Phase), values = Object.values(Phase);', []],
	['accepts nested metadata in arrays', 'Phase.ts', phase + 'export const rows = [{ phase: Phase.Logic }] as const;', []],
	['accepts as const followed by satisfies', 'Phase.ts', 'export const Phase = { Logic: 0 } as const satisfies Record<string, number>;', []],
	['rejects unrelated arrays', 'Phase.ts', phase + 'export const resolutions = [720, 1080] as const;', ['unrelatedExport']],
	['rejects array annotations without a value reference', 'Phase.ts', phase + phaseType + 'export const order: Phase[] = [];', ['unrelatedExport']],
	['rejects array casts without a value reference', 'Phase.ts', phase + 'export const order = [0 as typeof Phase.Logic];', ['unrelatedExport']],
	['rejects a property or string masquerading as a reference', 'Phase.ts', phase + 'export const labels = ["Phase", other.Phase, { Phase: 0 }];', ['unrelatedExport']],
	['rejects a shadowed name', 'Phase.ts', phase + 'export const list = [((Phase) => Phase.Logic)({Logic: 0})];', ['unrelatedExport']],
	['rejects indirect references', 'Phase.ts', phase + 'const first = Phase.Logic; export const list = [first];', ['unrelatedExport']],
	['rejects unrelated primitive exports', 'Phase.ts', phase + 'export const width = 1920;', ['unrelatedExport']],
	['rejects mutable exported values', 'Phase.ts', phase + 'export let values = [Phase.Logic];', ['unrelatedExport']],
	['rejects exported functions even when they read the object', 'Phase.ts', phase + 'export function get() { return Phase.Logic; }', ['unrelatedExport']],
	['rejects unrelated type aliases', 'Phase.ts', phase + 'export type Other = string;', ['unrelatedExport']],
	['allows standalone arrays in utilities', 'resolutions.ts', 'export const sizes = [720,1080] as const;', []],
	['accepts a normal entry point', 'main.ts', 'import { Game } from "./Game"; new Game().start();', []],
	['requires an entity filename in main', 'main.ts', 'export class Main {}', ['entityName']],
	['requires an entity filename in index', 'index.ts', 'export class Game {}', ['entityName']],
	['accepts PascalCase tests', 'Player.test.ts', 'export const answer = 1;', []],
	['accepts PascalCase specs', 'GameLoopPhase.spec.ts', 'export const answer = 1;', []],
	['accepts kebab-case specs', 'math-utils.spec.ts', 'export const answer = 1;', []],
	['rejects underscore test names', 'math_utils.test.ts', 'export const answer = 1;', ['utility']],
	['checks .mts implementations', 'wrong.mts', 'export class Game {}', ['entityName']],
	['checks .cts implementations', 'wrong.cts', 'class Game {} export = Game;', ['entityName']],
	['checks .mts typed utility modules', 'Wrong.mts', 'export const count: number = 1;', ['utility']],
	['supports extension-specific tests', 'Game.spec.cts', 'const count: number = 1;', []],
	['excludes .d.mts declarations', 'Global.d.mts', 'declare const answer: number;', []],
	['excludes .d.cts declarations', 'Global.d.cts', 'declare const answer: number;', []],
	['excludes TS configs', 'tools/vitest.config.ts', 'export default {};', []],
	['excludes MTS configs', 'eslint.config.mts', 'export default {};', []],
	['excludes CTS configs', 'jest.config.cts', 'export default {};', []],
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
	['rejects a non-PascalCase class name', 'answer.ts', 'export class answer {}', ['pascalCase']],
	['rejects an anonymous class', 'answer.ts', 'export default class {}', ['anonymousClass']],
	['rejects multiple public classes', 'Answer.ts', 'export class Answer {} export class Other {}', ['multipleEntities']],
	['rejects wrong enum filenames', 'phase.ts', 'export enum Phase { Logic }', ['entityName']],
	['accepts matching enum filenames', 'Phase.ts', 'export enum Phase { Logic }', []],
	['rejects wrong as const object filenames', 'phase.ts', 'export const Phase = { Logic: 0 } as const;', ['entityName']],
	['accepts companion types and derived arrays with as const objects', 'Phase.ts', 'export const Phase = { Logic: 0 } as const; export type Phase = (typeof Phase)[keyof typeof Phase]; export const Order = [Phase.Logic] as const;', []],
	['rejects a second as const object', 'Phase.ts', 'export const Phase = { Logic: 0 } as const; export const Other = { View: 0 } as const;', ['multipleEntities']],
	['accepts utility-local objects', 'make-phase.ts', 'export function makePhase() { const Phase = { Logic: 0 } as const; return Phase; }', []],
	['excludes declaration files', 'GlobalTypes.d.ts', 'declare const answer: number;', []],
	['excludes TSX files', 'Component.tsx', 'export default (): number => 42;', []],
];

for (const [name, filename, code, expected] of cases) {
	test(`filename rule ${name}`, () => {
		assert.ok(filenameConfig, 'The shared flat preset must register the filename rule');
		const linter = new Linter();
		const messages = linter.verify(code, [
			{ files: ['**/*.{ts,tsx,mts,cts}'], languageOptions: { parser } },
			filenameConfig,
		], { filename });
		assert.ok(!messages.some(({ fatal }) => fatal), JSON.stringify(messages));
		assert.deepEqual(messages.filter((message) => message.ruleId === ruleId).map(({ messageId }) => messageId), expected);
	});
}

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

test('filename diagnostics give one actionable suggestion per violation without autofixing files', () => {
	const message = (filename, code) => {
		const messages = new Linter().verify(code, [filenameConfig], { filename });
		assert.equal(messages.length, 1);
		assert.equal(messages[0].ruleId, ruleId);
		assert.equal(messages[0].fix, undefined);
		return messages[0].message;
	};
	assert.match(message('HTTPClient.spec_bad.mts', 'export const x = 1;'), /http-client-spec-bad\.mts/);
	assert.match(message('wrong.cts', 'export class Game {}'), /Game\.cts/);
	assert.match(message('Game.ts', 'export class Game {} export class Enemy {}'), /Enemy\.ts/);
	assert.match(message('Game.ts', 'export class Game {} export function helper() {}'), /helper/);
});

test('the default preset parses module extensions without opting into typed checks', async () => {
	const eslint = new ESLint({ overrideConfigFile: true, overrideConfig: agConfig });
	for (const ext of ['mts', 'cts']) {
		const [result] = await eslint.lintText('export const answer: number = 42;', { filePath: 'Wrong.' + ext });
		assert.deepEqual(result.messages.map(message => message.ruleId), [ruleId]);
	}
});

test('the default enum ban stays independent from filename checks and the AG-style processor', async () => {
	const cwd = join(testDirectory, 'fixtures', 'flat');
	const config = [...agConfig, ...codeStyle, { languageOptions: { parserOptions: { tsconfigRootDir: cwd } } }];
	const check = async rules => {
		const eslint = new ESLint({ cwd, overrideConfigFile: true, overrideConfig: [...config, { rules }] });
		const [result] = await eslint.lintText('export enum Phase { Logic }', { filePath: 'index.ts' });
		assert.equal(result.fatalErrorCount, 0);
		return result.messages.map(message => message.ruleId);
	};
	const both = await check({});
	assert.ok(both.includes('no-restricted-syntax') && both.includes(ruleId));
	const onlyFilename = await check({ 'no-restricted-syntax': 'off' });
	assert.ok(onlyFilename.includes(ruleId) && !onlyFilename.includes('no-restricted-syntax'));
	const onlySyntax = await check({ [ruleId]: 'off' });
	assert.ok(!onlySyntax.includes(ruleId) && onlySyntax.includes('no-restricted-syntax'));
	const standalone = new ESLint({ cwd, overrideConfigFile: true, overrideConfig: codeStyle });
	assert.equal((await standalone.calculateConfigForFile('index.ts')).rules[ruleId], undefined);
});
