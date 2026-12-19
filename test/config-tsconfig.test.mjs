import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

import ts from 'typescript';

const configType = process.env.TEST_CONFIG ?? 'flat';
assert.ok(['flat', 'legacy'].includes(configType), 'Unknown TEST_CONFIG: ' + configType);

const testDirectory = fileURLToPath(new URL('.', import.meta.url));
const projectDirectory = join(testDirectory, '..');
const consumerDirectory = join(testDirectory, 'fixtures', configType);
const consumerConfigPath = join(consumerDirectory, 'tsconfig.json');
const parsedConsumerConfig = ts.getParsedCommandLineOfConfigFile(consumerConfigPath, {}, {
	...ts.sys,
	onUnRecoverableConfigFileDiagnostic(diagnostic) {
		throw new Error(ts.flattenDiagnosticMessageText(diagnostic.messageText, '\n'));
	},
});
assert.ok(parsedConsumerConfig, 'Could not parse ' + consumerConfigPath);
assert.deepEqual(parsedConsumerConfig.errors, [], 'Consumer TypeScript config has errors');
const compilerOptions = parsedConsumerConfig.options;

function collectDiagnostics(sourceText, additionalFiles = {}) {
	const virtualFiles = new Map(
		Object.entries({
			'__tsconfig_test__.ts': sourceText,
			...additionalFiles,
		}).map(([fileName, content]) => [resolve(consumerDirectory, fileName), content]),
	);
	const options = { ...compilerOptions, noEmit: true };
	const host = ts.createCompilerHost(options);
	const originalGetSourceFile = host.getSourceFile.bind(host);
	const originalFileExists = host.fileExists.bind(host);
	const originalReadFile = host.readFile.bind(host);

	host.getSourceFile = (fileName, languageVersion, onError, shouldCreateNewSourceFile) => {
		const content = virtualFiles.get(resolve(fileName));
		if (content !== undefined) {
			return ts.createSourceFile(fileName, content, languageVersion, true);
		}
		return originalGetSourceFile(fileName, languageVersion, onError, shouldCreateNewSourceFile);
	};
	host.fileExists = (fileName) => virtualFiles.has(resolve(fileName)) || originalFileExists(fileName);
	host.readFile = (fileName) => virtualFiles.get(resolve(fileName)) ?? originalReadFile(fileName);

	const program = ts.createProgram([...virtualFiles.keys()], options, host);
	return ts.getPreEmitDiagnostics(program).filter(
		(diagnostic) => diagnostic.file && virtualFiles.has(resolve(diagnostic.file.fileName)),
	);
}

function diagnosticMessage(diagnostic) {
	return ts.flattenDiagnosticMessageText(diagnostic.messageText, '\n');
}

function assertHasDiagnostic(diagnostics, expectedCode, option) {
	const matchingDiagnostic = diagnostics.find(({ code }) => code === expectedCode);
	assert.ok(
		matchingDiagnostic,
		'Expected TS' +
			expectedCode +
			' for compiler option "' +
			option +
			'"; received: ' +
			diagnostics.map(diagnosticMessage).join('; '),
	);
}

const lintingOptionCases = [
	{ option: 'strict', kind: 'configured', expectedValue: true },
	{
		option: 'strictNullChecks',
		diagnosticCode: 2322,
		sourceText: 'export const invalid: string = null;',
	},
	{
		option: 'strictFunctionTypes',
		diagnosticCode: 2322,
		sourceText: [
			'interface Animal { name: string; }',
			'interface Dog extends Animal { bark(): void; }',
			'function handleDog(dog: Dog): void { dog.bark(); }',
			'export const handleAnimal: (animal: Animal) => void = handleDog;',
		].join('\n'),
	},
	{
		option: 'strictBindCallApply',
		diagnosticCode: 2345,
		sourceText: [
			'function getLength(value: number): number { return value; }',
			'export const invalidCall = getLength.call(undefined, "wrong");',
		].join('\n'),
	},
	{
		option: 'strictPropertyInitialization',
		diagnosticCode: 2564,
		sourceText: 'export class Example { value: string; }',
	},
	{
		option: 'noImplicitAny',
		diagnosticCode: 7006,
		sourceText: 'export function identity(value) { return value; }',
	},
	{
		option: 'noImplicitThis',
		diagnosticCode: 2683,
		sourceText: 'export function getName() { return this.name; }',
	},
	{
		option: 'noImplicitReturns',
		diagnosticCode: 2366,
		sourceText: [
			'export function getStatus(ready: boolean): string {',
			'	if (ready) return "ready";',
			'}',
		].join('\n'),
	},
	{
		option: 'noImplicitOverride',
		diagnosticCode: 4114,
		sourceText: [
			'class Base { run(): void {} }',
			'export class Child extends Base { run(): void {} }',
		].join('\n'),
	},
	{
		option: 'useUnknownInCatchVariables',
		forbiddenDiagnosticCode: 2322,
		sourceText: [
			'export function readMessage(): string {',
			'	try { throw new Error("failure"); }',
			'	catch (error) {',
			'		const message: string = error;',
			'		return message;',
			'	}',
			'}',
		].join('\n'),
	},
	{
		option: 'alwaysStrict',
		kind: 'emit',
		expectedValue: true,
	},
	{
		option: 'noUnusedLocals',
		diagnosticCode: 6133,
		sourceText: [
			'export function getCount(): number {',
			'	const unusedValue = 1;',
			'	return 0;',
			'}',
		].join('\n'),
	},
	{
		option: 'noUnusedParameters',
		diagnosticCode: 6133,
		sourceText: 'export function getCount(unusedParameter: number): number { return 0; }',
	},
	{
		option: 'noFallthroughCasesInSwitch',
		diagnosticCode: 7029,
		sourceText: [
			'export function getResult(value: number): number {',
			'	switch (value) {',
			'		case 1:',
			'			value += 1;',
			'		case 2:',
			'			return value;',
			'		default:',
			'			return 0;',
			'	}',
			'}',
		].join('\n'),
	},
	{
		option: 'noUncheckedIndexedAccess',
		forbiddenDiagnosticCode: 2322,
		sourceText: [
			'export function first(values: number[]): number {',
			'	const value: number = values[0];',
			'	return value;',
			'}',
		].join('\n'),
	},
	{
		option: 'noPropertyAccessFromIndexSignature',
		diagnosticCode: 4111,
		sourceText: [
			'interface Dictionary { [key: string]: string; }',
			'const dictionary: Dictionary = {};',
			'export const value = dictionary.missing;',
		].join('\n'),
	},
	{
		option: 'exactOptionalPropertyTypes',
		forbiddenDiagnosticCode: 2375,
		sourceText: [
			'interface Options { label?: string; }',
			'export const options: Options = { label: undefined };',
		].join('\n'),
	},
	{
		option: 'allowUnusedLabels',
		diagnosticCode: 7028,
		sourceText: 'unusedLabel: {}',
	},
	{
		option: 'allowUnreachableCode',
		diagnosticCode: 7027,
		sourceText: [
			'export function getValue(): number {',
			'	return 1;',
			'	const unreachableValue = 2;',
			'}',
		].join('\n'),
	},
];

test('covers every compiler option in the tsconfig.base.json Linting section', () => {
	const baseConfigPath = join(projectDirectory, 'tsconfig.base.json');
	const baseConfigText = readFileSync(baseConfigPath, 'utf8');
	const lintingMarker = baseConfigText.indexOf('/* Linting */');
	assert.notEqual(lintingMarker, -1, 'Could not find the Linting section in tsconfig.base.json');

	const baseConfig = ts.parseJsonText(baseConfigPath, baseConfigText);
	const root = baseConfig.statements[0]?.expression;
	assert.ok(root && ts.isObjectLiteralExpression(root), 'Could not parse tsconfig.base.json');
	const compilerOptionsProperty = root.properties.find(
		(property) =>
			ts.isPropertyAssignment(property) &&
			property.name.getText(baseConfig).replace(/["']/g, '') === 'compilerOptions',
	);
	assert.ok(
		compilerOptionsProperty && ts.isObjectLiteralExpression(compilerOptionsProperty.initializer),
		'Could not find compilerOptions in tsconfig.base.json',
	);

	const configuredOptions = compilerOptionsProperty.initializer.properties
		.filter(
			(property) =>
				ts.isPropertyAssignment(property) && property.getStart(baseConfig) > lintingMarker,
		)
		.map((property) =>
			ts.isIdentifier(property.name)
				? property.name.text
				: property.name.getText(baseConfig).slice(1, -1),
		)
		.sort();
	const coveredOptions = lintingOptionCases.map(({ option }) => option).sort();
	const missingCases = configuredOptions.filter((option) => !coveredOptions.includes(option));
	const unexpectedCases = coveredOptions.filter((option) => !configuredOptions.includes(option));

	assert.deepEqual(missingCases, [], 'Missing TypeScript option cases: ' + missingCases.join(', '));
	assert.deepEqual(
		unexpectedCases,
		[],
		'Cases do not map to Linting options: ' + unexpectedCases.join(', '),
	);
});

for (const testCase of lintingOptionCases) {
	const { option, kind, expectedValue, diagnosticCode, forbiddenDiagnosticCode, sourceText } = testCase;
	test(configType + ' checks TypeScript option "' + option + '"', () => {
		if (kind === 'configured') {
			assert.equal(compilerOptions[option], expectedValue);
			return;
		}

		if (kind === 'emit') {
			assert.equal(compilerOptions[option], expectedValue);
			const output = ts.transpileModule('const value = 1;', {
				compilerOptions: {
					target: ts.ScriptTarget.ES5,
					module: ts.ModuleKind.None,
					alwaysStrict: compilerOptions.alwaysStrict,
				},
			}).outputText;
			assert.match(output, /^"use strict";/);
			return;
		}

		const diagnostics = collectDiagnostics(sourceText);
		if (diagnosticCode !== undefined) {
			assertHasDiagnostic(diagnostics, diagnosticCode, option);
		}
		if (forbiddenDiagnosticCode !== undefined) {
			assert.ok(
				!diagnostics.some(({ code }) => code === forbiddenDiagnosticCode),
				'Unexpected TS' + forbiddenDiagnosticCode + ' with compiler option "' + option + '"',
			);
		}
	});
}

test(configType + ' requires explicit type-only imports with the configured TS option', () => {
	const legacyConfigResult = ts.readConfigFile(join(projectDirectory, 'tsconfig.json'), ts.sys.readFile);
	const ts5ConfigResult = ts.readConfigFile(join(projectDirectory, 'tsconfig.v5.json'), ts.sys.readFile);
	assert.ifError(legacyConfigResult.error);
	assert.ifError(ts5ConfigResult.error);
	assert.equal(legacyConfigResult.config.compilerOptions.importsNotUsedAsValues, 'error');
	assert.equal(ts5ConfigResult.config.compilerOptions.verbatimModuleSyntax, true);

	const usesVerbatimModuleSyntax = compilerOptions.verbatimModuleSyntax === true;
	if (!usesVerbatimModuleSyntax) {
		assert.ok(
			compilerOptions.importsNotUsedAsValues !== undefined,
			'Expected importsNotUsedAsValues in the active TypeScript 4.9 config',
		);
	}

	const diagnostics = collectDiagnostics(
		[
			'import { Widget } from "./widget";',
			'export const widget: Widget = { value: "ready" };',
		].join('\n'),
		{ 'widget.ts': 'export interface Widget { value: string; }' },
	);
	const typeImportDiagnostic = diagnostics.find((diagnostic) =>
		/import type|type-only import/i.test(diagnosticMessage(diagnostic)),
	);

	assert.ok(
		typeImportDiagnostic,
		'Expected the active import-syntax option to require an explicit type-only import',
	);
});
