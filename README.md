# ag-eslint-ts

Shared ESLint 9 and TypeScript 5 settings for type-aware linting, architecture checks and code formatting.
Use Prettier by default or run AG-style from the command line on JavaScript and TypeScript files.

<p align="left">
  <a href="https://www.npmjs.com/package/@alexey-gara/ag-eslint-ts">
    <img src="https://img.shields.io/npm/v/@alexey-gara/ag-eslint-ts" alt="npm version" />
  </a>
  <a href="https://www.npmjs.com/package/@alexey-gara/ag-eslint-ts">
    <img src="https://img.shields.io/npm/dm/@alexey-gara/ag-eslint-ts" alt="npm downloads per month" />
  </a>
  <a href="https://github.com/AlexeyGara/ag-eslint-ts/blob/main/LICENSE">
    <img src="https://img.shields.io/github/license/AlexeyGara/ag-eslint-ts" alt="license" />
  </a>
</p>

## FEATURES

- 🛡️ **[TypeScript settings](#typescript-settings)** catch missing returns, unused variables and implicit `any` types at compile time.
- 🔎 **[ESLint rules](#eslint-rules)** check naming, type-only imports, return types and unhandled promises in TS and TSX.
- 📁 **[TypeScript file naming](#typescript-file-naming)** checks PascalCase filenames for public entities and kebab-case filenames for utilities.
- 🎨 **[AG-style formatting](#ag-style-formatting)** aligns declarations, sorts imports and wraps long expressions in JavaScript and TypeScript, including JSX and TSX.
- 🔀 **[Optional Prettier formatting](#optional-prettier-formatting)** runs by default and switches off when you apply AG-style last.
- 🧱 **[Architecture rules](#architecture-rules)** block direct Pixi imports and enforce dependency boundaries between application layers.
- ⚡ **[Command-line fixes](#command-line-fixes)** format files with `eslint --fix` without an editor or a TypeScript project.
- 🎛️ **[Formatting controls](#formatting-controls)** preserve hand-aligned code between `@formatter:off` and `@formatter:on` comments.

## Installation

Install the package and its peers as development dependencies. The configuration runs in Node.js and adds no code to your application bundle. CI tests Node.js 22 and 24.

```bash
pnpm add -D @alexey-gara/ag-eslint-ts@2 eslint@9 'typescript@^5' 'prettier@^3.5.3'
```

Prettier is a required peer even when you turn off its ESLint rule. Choose one formatter per file to avoid conflicting edits.

### Upgrading from 1.x

1. Install the dependencies above. Use the [ESM flat config](#usage) in `eslint.config.mjs`. Version 2 removes the CommonJS presets.
2. If you extended `@alexey-gara/ag-eslint-ts/tsconfig.v5.json`, switch to [`@alexey-gara/ag-eslint-ts/tsconfig.json`](#typescript-settings). The shared config enables `verbatimModuleSyntax`. Use `import type` and `export type` for types.
3. Rename any `@stylistic/ts/member-delimiter-style` override to `@stylistic/member-delimiter-style`.
4. Run `pnpm exec eslint src` to review [filename errors](#typescript-file-naming). Rename files and update imports manually, or disable this rule while you migrate.

The default preset keeps Prettier. To switch formatters, [apply AG-style last](#optional-prettier-formatting) or [run it on its own](#command-line-fixes).

## Usage

For type-aware linting with Prettier, save this as `eslint.config.mjs` in your project root.

```js
import agConfig from '@alexey-gara/ag-eslint-ts';

export default agConfig;
```

Include your `.ts` and `.tsx` files in the project's `tsconfig.json`. You can use your existing compiler settings or [extend the shared settings](#typescript-settings).

```bash
pnpm exec eslint src
```

This reports violations without writing files. For example, a standalone `Promise.resolve(42);` statement triggers `@typescript-eslint/no-floating-promises`. To format files without project checks, use [the standalone preset](#command-line-fixes).

## Feature details

### TypeScript settings

Extend the shared configuration in `tsconfig.json`. With `verbatimModuleSyntax` enabled, use `import type` for imports used only as types.

```json
{
  "extends": "@alexey-gara/ag-eslint-ts/tsconfig.json",
  "include": ["src/**/*.ts", "src/**/*.tsx"]
}
```

Run `npx tsc --showConfig` to inspect the effective options and `pnpm exec tsc --noEmit` to check the project. The compiler settings come from [tsconfig.base.json](tsconfig.base.json) and [tsconfig.json](tsconfig.json).

| Area | Shared settings |
| --- | --- |
| Target and modules | `ES2020` target, `ESNext` modules and `node` resolution. Libraries include `ES2020`, `DOM` and `DOM.Iterable`. |
| Build | `isolatedModules`, `moduleDetection: "force"`, `noEmit`, `resolveJsonModule`, `useDefineForClassFields` and `skipLibCheck` |
| Decorators | `experimentalDecorators` and `emitDecoratorMetadata` |
| Strictness | `strict`, `alwaysStrict`, `strictNullChecks`, `strictFunctionTypes`, `strictBindCallApply` and `strictPropertyInitialization` |
| Safety | `noImplicitAny`, `noImplicitThis`, `noImplicitReturns` and `noImplicitOverride` |
| Diagnostics | `noUnusedLocals`, `noUnusedParameters`, `noFallthroughCasesInSwitch` and `noPropertyAccessFromIndexSignature`. Unused labels and unreachable code are errors. |
| Disabled checks | `useUnknownInCatchVariables`, `noUncheckedIndexedAccess` and `exactOptionalPropertyTypes` are `false`. |

### ESLint rules

The default preset uses the TypeScript project service for TS and TSX. It requires explicit function return types, separates type-only imports and flags floating or misused promises. Private members use names like `_total` and static readonly properties use names like `MAX_SIZE`.

[Browse the published ESLint rules](https://alexeygara.github.io/ag-eslint-ts/rules/) in Config Inspector. For this checkout, run `pnpm inspect-eslint` from the repository root. Override individual [shared rules](.eslint-rules.json) in a later flat config entry.

From a checkout with development dependencies installed, run `pnpm test` to verify the default rules, filename conventions, architecture boundaries, compiler diagnostics and style fixes. The style tests check that a second pass leaves the result unchanged. Pull requests also build both Config Inspectors.

### TypeScript file naming

The default preset enables [`ag/typescript-file-name`](rules/typescript-file-name.mjs) as an error for `.ts`, `.mts` and `.cts`. It suggests names without renaming files or rewriting imports. The standalone AG-style and architecture presets skip this check.

| Module | ✅ Valid filename | ❌ Invalid filename |
| --- | --- | --- |
| `export class GameLoop {}` | `GameLoop.ts` | `game-loop.ts` |
| `export const Player = class InternalPlayer {}` | `Player.mts` | `InternalPlayer.mts` |
| `export const Phase = { Logic: 0 } as const` | `Phase.ts` | `phase.ts` |
| `export default (): number => 42;` | `format-time.ts` | `FormatTime.ts` |
| Types or interfaces only | `game-types.cts` | `GameTypes.cts` |
| Tests and specs | `Player.test.ts`, `math-utils.spec.ts` | `math_utils.test.ts` |

Give each public class, enum or primary `as const` object its own file. Match its PascalCase name exactly, including acronyms and digits such as `URLParser` and `Matrix2D`. Private helpers can stay in the module. Exporting a helper later with `export { helper }` makes it public.

A named class inside a factory does not determine the filename. A factory that returns `class {}` triggers `anonymousClass`. Give the class a name or assign the expression to a named variable.

#### Keep related exports together

In `Phase.ts`, the type, order and labels can stay with `Phase` because each references it directly.

```ts
export const Phase = { Logic: 0, Render: 1 } as const;
export type Phase = (typeof Phase)[keyof typeof Phase];

export const order: Phase[] = [Phase.Logic, Phase.Render];
export const labels = {
  [Phase.Logic]: "Logic",
  [Phase.Render]: "Render",
} as const satisfies Record<Phase, string>;
```

An array exported alongside an enum or constant object needs a direct reference to that entity in its **value**. For example, `export const order: Phase[] = [];` fails because only the annotation mentions `Phase`. A local array can hold unrelated data. Derived constants such as `Object.keys(Phase)` and `Object.values(Phase)` are also allowed.

#### Scope and overrides

- Utility modules use kebab-case. Test and spec names accept either kebab-case or PascalCase before `.test` or `.spec`.
- `index.ts` can re-export symbols and `main.ts` can start the application. Declaring `export class GameLoop {}` in either file still requires `GameLoop.ts`.
- The rule skips TSX, declaration files (`.d.ts`, `.d.mts`, `.d.cts`), `*.config.ts` and its `.mts` and `.cts` variants, and files under `dist`, `build`, `temp` or `node_modules`.
- The default preset separately forbids enums in TS and TSX through `no-restricted-syntax`. Disabling that restriction leaves filename checks in place.

To disable filename checks only, put this override last in `eslint.config.mjs`.

```js
import agConfig from '@alexey-gara/ag-eslint-ts';

export default [
  ...agConfig,
  { rules: { 'ag/typescript-file-name': 'off' } }
];
```

### AG-style formatting

The [style preset](code-style.mjs) works [on its own](#command-line-fixes) or [after the default preset](#optional-prettier-formatting). For example, `const point={x:1,y:2};` becomes `const point = { x: 1, y: 2 };` in TypeScript and `const point = {x: 1, y: 2};` in JavaScript.

| Area | Behavior |
| --- | --- |
| Files | TS, TSX, MTS, CTS, JS, JSX, MJS and CJS. Layout rules skip `main.ts` at any depth. Other checks can still run. |
| Whitespace | LF, tabs at four columns and no trailing spaces. Up to one blank line in TS and two in JS. Standalone formatting preserves quote, trailing comma, semicolon and final newline choices. |
| Types and alignment | `value:number` and `(x:number) => string`. Align multiline TS object values and consecutive assignments. |
| Control flow | `if(x)`, `for(...)` and `catch(e)`. Add braces to conditions and, in TS, loops. Start `else`, `catch` and the trailing `while` of a braced do-loop on a new line. TS also moves `finally`. |
| Blocks | Keep short TS blocks where possible. Expand nonempty functions, classes and JS blocks. Separate methods and top-level declarations. |
| Imports | Sort members and contiguous groups by module name. Preserve bare imports, comments and blank lines as ordering boundaries. Align TS import clauses and split multiple named TS imports across lines. |
| Wrapping | Aim for 120 columns. Break lists, expressions and call chains at syntax boundaries and align continuations where possible. Long lines can still trigger warnings. The width check exempts comments, URLs, strings, templates and regular expressions. |

Import order can affect module initialization, even with named exports. Separate order-sensitive imports with a blank line or disable `ag-style/imports` in a later config entry. Review the diff before formatting a whole repository.

Wrapping depends on syntax and can differ from an IDE formatter. The preset leaves token contents, import path selection, code generation, completions and visual guides to your project or editor.

Explore the [AG-style rule list](https://alexeygara.github.io/ag-eslint-ts/style/rules/) for the published release or run `pnpm inspect-style` in a local checkout.

### Optional Prettier formatting

The default preset runs Prettier through `prettier/prettier`. To keep the quality checks and use AG-style, put `codeStyle` last in `eslint.config.mjs`.

```js
import agConfig from '@alexey-gara/ag-eslint-ts';
import codeStyle from '@alexey-gara/ag-eslint-ts/code-style';

export default [
  { ignores: ['dist/**', 'coverage/**'] },
  ...agConfig,
  ...codeStyle
];
```

This disables `prettier/prettier` for all supported extensions, including `main.ts`. With both presets, `--fix` can also update type-only imports, semicolons and other fixable violations. Use the standalone preset for formatting alone.

### Architecture rules

The default preset includes the [architecture boundaries](architecture-rules.json). For example, `src/core` cannot depend on `src/app`, `src/game` or `src/platform`. The rules also restrict parent-directory imports and direct imports from `pixi.js`, `pixi.js/*` and `@pixi/*`.

To add these checks to an existing TypeScript flat config, append the single `architecture` object. Here `./eslint-base.mjs` exports your existing array of config entries.

```js
import otherConfig from './eslint-base.mjs';
import architecture from '@alexey-gara/ag-eslint-ts/architecture';

export default [...otherConfig, architecture];
```

### Command-line fixes

To use the AG-style on its own, save this as `eslint.config.mjs` in your project root.

```js
import codeStyle from '@alexey-gara/ag-eslint-ts/code-style';

export default codeStyle;
```

Run these commands from that directory to preview differences, apply fixes and check the result. Only the second command writes files.

```bash
pnpm exec eslint src
pnpm exec eslint src --fix
pnpm exec eslint src
```

Replace `src` with a file or directory. With npm, run `npx eslint src --fix`. The standalone preset works without a `tsconfig.json` or a Prettier pass.

To keep your usual config, save the standalone example as `eslint.style.mjs` and run `pnpm exec eslint --config eslint.style.mjs src --fix`.

### Formatting controls

Use matching line or block comments to protect manually arranged code from AG-style fixes.

```ts
// @formatter:off
const coordinates = [ 1,  2,  3 ];
// @formatter:on
```

An unmatched opening marker protects the rest of the file. Other quality diagnostics remain visible. Keep the preset's ESLint processor in place for these files. It handles protected regions and continuation alignment.

## License

[MIT](LICENSE)
