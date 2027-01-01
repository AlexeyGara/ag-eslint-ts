// Exercise the published code-style entry point on in-memory JS and TS fixtures.
// Run with pnpm test. Every fixed sample must pass a second lint without edits.
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import { ESLint } from 'eslint';

import agConfig from '@alexey-gara/ag-eslint-ts';
import style from '@alexey-gara/ag-eslint-ts/code-style';

const standalone = new ESLint({ overrideConfigFile: true, overrideConfig: style, fix: true });

async function format(filePath, text, engine = standalone) {
	const [result] = await engine.lintText(text, { filePath });
	assert.deepEqual(result.messages, []);
	const output = result.output ?? text;
	const [second] = await engine.lintText(output, { filePath });
	assert.deepEqual(second.messages, []);
	assert.equal(second.output, undefined, 'Formatting must reach a fixed point');
	return output;
}

test('standalone TS fixes the exported colon, arrow, block and brace conventions', async () => {
	const input = 'export function f(x: number): number{if(x)return x;return 0;}';
	assert.equal(await format('case.ts', input), [
		'export function f(x:number):number {',
		'\tif(x) { return x; }',
		'\treturn 0;',
		'}',
	].join('\n'));
	assert.equal(await format('case.mts', 'type Fn = (a: string) => number;'), 'type Fn = (a:string) => number;');
	assert.equal(await format('case.cts', 'const obj={x:1,y:2};'), 'const obj = { x: 1, y: 2 };');
});

test('formatting alone preserves semicolon and quote choices', async () => {
	assert.equal(await format('case.ts', "let label: string='yes'"), "let label:string = 'yes'");
	assert.equal(await format('case.cjs', 'module.exports={a:1,b:2};'), 'module.exports = {a: 1, b: 2};');
	assert.equal(await format('case.mjs', 'export const v={ x:1 }'), 'export const v = {x: 1}');
});

test('JS requires conditional braces but leaves unbraced loops alone', async () => {
	assert.equal(await format('case.js', 'if (x) a(); else b();\nwhile (x) run();'), [
		'if(x) {', '\ta();', '}', 'else {', '\tb();', '}', 'while(x) run();',
	].join('\n'));
});

test('TS control flow puts continuation keywords on their own lines', async () => {
	assert.equal(await format('case.ts',
		'do x++; while (x<2);\ntry {foo()} catch (e) {bar(e)} finally {baz()}'), [
		'do { x++; }', 'while(x < 2);', 'try { foo() }', 'catch(e) { bar(e) }', 'finally { baz() }',
	].join('\n'));
	const js = await format('case.js', 'try{foo()}catch(e){x()}finally {exit()}');
	assert.match(js, /\}\ncatch\(e\) \{[\s\S]+\} finally \{/);
});

test('TSX and JSX retain the text between elements', async () => {
	for(const ext of ['jsx', 'tsx']) {
		const text = 'const View = (p) => <div title = { p.label }>hi { p.value }</div>;';
		assert.equal(await format('view.' + ext, text), 'const View = (p) => <div title={p.label}>hi {p.value}</div>;');
	}
});

test('TS aligns values, adjacent assignments and import sources', async () => {
	const text = [
		"import {longName} from './b';", "import {a} from './a';",
		'const x: number=1;', 'const longer: number=2;', 'const foo={', 'x:1,', 'longer:2', '};',
	].join('\r\n');
	assert.equal(await format('case.ts', text), [
		"import { a }        from './a';", "import { longName } from './b';", '',
		'const x:number      = 1;', 'const longer:number = 2;', 'const foo = {',
		'\tx:      1,', '\tlonger: 2', '};',
	].join('\n'));
});

test('sorts named imports without moving bare side-effect imports', async () => {
	const text = "import {z,a} from './z';\nimport './init';\nimport {b} from './a';";
	const output = await format('case.ts', text);
	assert.equal(output, "import {\n\ta,\n\tz\n} from './z';\nimport './init';\nimport { b } from './a';");
});

test('class and interface fields stay together, methods get a blank line', async () => {
	assert.equal(await format('case.ts', 'interface Shape { name: string; get(): number; size: number; }'),
		'interface Shape {\n\tname:string;\n\n\tget():number;\n\n\tsize:number;\n}');
	assert.equal(await format('case.ts', 'class C{ x: number=1; show(): void{print(this.x);} }'),
		'class C {\n\tx:number = 1;\n\n\tshow():void {\n\t\tprint(this.x);\n\t}\n}');
});

test('wraps long calls and aligns continuations at tab width four', async () => {
	const args = Array(9).fill('aLongArgumentHere');
	const output = await format('case.ts', 'const result = calculate(' + args.join(', ') + ');');
	assert.ok(output.includes('\n\t= calculate('));
	assert.ok(output.split('\n').every(line => line.replaceAll('\t', '    ').length <= 120));
	assert.equal(output.match(/aLongArgumentHere/g).length, args.length);
	assert.equal(await format('case.ts', 'f(first,\nsecond);'), 'f(first,\n  second);');
});

test('protects formatter fences, literal lookalikes and main.ts', async () => {
	const raw = 'const x  : number=  2;  ';
	for(const fence of ['// @formatter:off\n' + raw + '\n// @formatter:on', '/* @formatter:off */\n' + raw + '\n/* @formatter:on */']) {
		assert.equal(await format('case.ts', fence + '\nlet k: number=3;'), fence + '\nlet k:number = 3;');
	}
	const template = 'const text = `first\n// @formatter:off\nlast`;';
	assert.equal(await format('case.ts', template + '\nlet x: number=2;'), template + '\nlet x:number = 2;');
	assert.equal(await format('case.ts', '// @formatter:off\n' + raw), '// @formatter:off\n' + raw);
	assert.equal(await format('src/main.ts', raw), raw);
});

test('combined preset keeps typed checks and disables only the Prettier pass', async () => {
	const cwd = fileURLToPath(new URL('./fixtures/flat/', import.meta.url));
	const engine = new ESLint({
		cwd, fix: true, overrideConfigFile: true,
		overrideConfig: [...agConfig, ...style, { languageOptions: { parserOptions: { tsconfigRootDir: cwd } } }],
	});
	const base = new ESLint({ cwd, overrideConfigFile: true, overrideConfig: agConfig });
	const config = await engine.calculateConfigForFile('index.ts');
	assert.equal((await base.calculateConfigForFile('index.ts')).rules['prettier/prettier'][0], 2);
	assert.equal(config.rules['prettier/prettier'][0], 0);
	assert.equal(config.rules['@typescript-eslint/no-floating-promises'][0], 2);
	assert.equal(await format('index.ts', 'export const answer: number=42', engine), 'export const answer:number = 42;');
});

test('wraps expressions and aligns parameters without altering literal contents', async () => {
	assert.equal(await format('case.ts', 'const result =\n test(x);'), 'const result\n\t= test(x);');
	assert.equal(await format('case.ts', 'function go(a: number,\nb: number) {}'),
		'function go(a:number,\n\t\t\tb:number) {}');
	const expression = await format('case.ts', 'const x = a +\nb +\nc;');
	assert.equal(expression, 'const x = a +\n\t\t  b +\n\t\t  c;');
	const long = 'a'.repeat(150);
	assert.equal(await format('case.js', 'print("' + long + '");'), 'print("' + long + '");');
});

test('preserves comments, call order and nested branch structure', async () => {
	const input = 'if(a){if(b)x();else y();}else z();';
	assert.equal(await format('case.ts', input),
		'if(a) {\n\tif(b) { x(); }\n\telse { y(); }\n}\nelse { z(); }');
	const imports = "import { z } from './z';\n// initialization order\nimport { a } from './a';";
	assert.equal(await format('case.ts', imports), imports);
});

test('collapses accidental spaces without undoing column alignment', async () => {
	assert.equal(await format('case.ts', 'const  x    :    number   =   2;  '), 'const x:number = 2;');
	assert.equal(await format('case.js', 'const   n     =  2;'), 'const n = 2;');
	assert.equal(await format('case.ts', 'let x=  2;\nlet long=  3;'), 'let x    = 2;\nlet long = 3;');
});

test('formatter tags still work when a project turns off alignment', async () => {
	const engine = new ESLint({
		overrideConfigFile: true, fix: true,
		overrideConfig: [...style, { rules: { 'ag-style/columns': 'off' } }],
	});
	const raw = '// @formatter:off\nconst  x: number=   1;    //keep\n// @formatter:on';
	assert.equal(await format('case.ts', raw + '\nlet  y=  3;    // aligned', engine),
		raw + '\nlet y = 3;    // aligned');
});
