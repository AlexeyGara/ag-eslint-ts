# ag-eslint-ts

<p align="left">
  Shared <b>ESLint</b> & <b>TypeScript</b> configuration for streamlined development.
</p>

<p align="left">
  <a href="https://www.npmjs.com/package/@alexey-gara/ag-eslint-ts">
    <img src="https://img.shields.io/npm/v/@alexey-gara/ag-eslint-ts" alt="npm version" />
  </a>
  <a href="https://www.npmjs.com/package/@alexey-gara/ag-eslint-ts">
    <img src="https://img.shields.io/npm/dm/@alexey-gara/ag-eslint-ts" alt="npm downloads" />
  </a>
  <a href="https://github.com/AlexeyGara/ag-eslint-ts/blob/main/LICENSE">
    <img src="https://img.shields.io/github/license/AlexeyGara/ag-eslint-ts" alt="license" />
  </a>
</p>

## Features

- ✅ **Strict TypeScript 5 settings** catch missing returns, unused variables and implicit `any` types.
- ✅ **[ESLint rules](https://alexeygara.github.io/ag-eslint-ts/rules/)** check naming, type-only imports, return types and unhandled promises.
- ✅ **[AG-style formatting](#formatting-behavior)** aligns declarations, sorts imports and wraps long expressions in JavaScript and TypeScript, including JSX and TSX. [🔗 Browse the full rule list.](https://alexeygara.github.io/ag-eslint-ts/style/rules/)
- ✅ **Optional Prettier formatting** is enabled by default. Applying AG-style last turns it off while keeping type-aware checks.
- ✅ **[Architecture rules](#architecture-checks)** restrict direct Pixi imports and enforce dependency boundaries between application layers.
- ✅ **[Command-line fixes](#format-files-from-a-terminal)** let you run `eslint --fix` with the standalone style preset without an editor or a `tsconfig.json`.
- ✅ **Formatting controls** preserve manually arranged code between `@formatter:off` and `@formatter:on` comments.

## Installation

Use ESLint 9 with a flat ESM config, TypeScript 5 and Prettier 3. Node 22 and 24 are tested in CI.

```bash
pnpm add -D @alexey-gara/ag-eslint-ts eslint@9 'typescript@^5' 'prettier@^3.5.3'
```

## Format files from a terminal

To use the AG-style on its own, save this as `eslint.config.mjs` in your project root.

```js
import codeStyle from '@alexey-gara/ag-eslint-ts/code-style';

export default codeStyle;
```

Run the following commands from that directory. The first reports differences, the second writes fixes, and the last checks the result.

```bash
pnpm exec eslint src
pnpm exec eslint src --fix
pnpm exec eslint src
```

With npm, use `npx eslint src --fix`. Replace `src` with a file or directory. The standalone preset works without a TypeScript project, editor, or Prettier formatting pass. To use it occasionally alongside a different config, save the example as `eslint.style.mjs` and run `pnpm exec eslint --config eslint.style.mjs src --fix`.

### Combine style and type-aware checks

The default export retains its existing Prettier integration. For that setup alone, use `export default agConfig`. To use AG-style formatting, put the style preset last.

```js
import agConfig from '@alexey-gara/ag-eslint-ts';
import codeStyle from '@alexey-gara/ag-eslint-ts/code-style';

export default [
  { ignores: ['dist/**', 'coverage/**'] },
  ...agConfig,
  ...codeStyle
];
```

The root preset uses TypeScript project services for TS and TSX. Include these files in your project's tsconfig. The style preset turns off `prettier/prettier` for the supported extensions and keeps the project's quality rules. Running `--fix` with both presets can therefore also change type-only imports, semicolons and other fixable violations. Use the standalone configuration for formatting alone. Avoid a second formatter on the same files.

### Formatting behavior

| Area | Behavior |
| --- | --- |
| File types | TS, TSX, MTS, CTS, JS, JSX, MJS and CJS. The style rules skip `main.ts` at any depth. Other configured checks may still apply. |
| Whitespace | LF, tabs at four columns, no trailing spaces. Up to one blank line in TS and two in JS. Preserve existing quotes, trailing commas, semicolons and final newline choices when using style alone. |
| Types and objects | `value:number` and `(x:number) => string`. Use `{ x: 1 }` in TS and `{x: 1}` in JS. Align multiline TS object values and consecutive assignments. |
| Control flow | `if(x)`, `for(...)`, `catch(e)`. Add braces to conditions, and in TS to loops too. Start `else`, `catch` and the trailing `while` of a braced do-loop on a new line. TS also moves `finally`. |
| Blocks | Keep short TS blocks where possible. Expand nonempty functions, classes and JS blocks. Separate methods and top-level declarations. |
| Imports | Sort members and contiguous groups by module name. Preserve bare imports, comments and blank lines as ordering boundaries. Align TS import clauses and split multiple named TS imports. |
| Wrapping | Target 120 columns, using lists, operators and call chains as breakpoints. Align continuations where possible. Long unbreakable code can still trigger a warning. Comments, URLs, strings, templates and regexes are exempt from the width check. |

Import order can affect modules with initialization logic, including modules with named exports. Separate order-sensitive imports with a blank line or disable `ag-style/imports` in a later config object.

Use matching comment markers to keep manually arranged code. An unmatched opening marker protects through the end of the file.

```ts
// @formatter:off
const coordinates = [ 1,  2,  3 ];
// @formatter:on
```

Block comments with the same markers work too. The preset uses an ESLint processor for these regions and continuation alignment. Avoid replacing it with another processor for the same files. Unrelated quality diagnostics remain visible.

Wrapping is a set of syntax-aware fixes, not a byte-for-byte recreation of an IDE formatter. The preset leaves token contents, import path selection, code generation, completions and visual guides to the project or editor. Inspect a diff before applying a repo-wide format.

## Architecture checks

The default config includes Pixi and source-layer restrictions. To add just those checks to another flat config, import the single architecture object.

```js
import otherConfig from './eslint-base.mjs';
import architecture from '@alexey-gara/ag-eslint-ts/architecture';

export default [...otherConfig, architecture];
```

## TypeScript setup

Extend the shared compiler settings in `tsconfig.json`. The preset enables `verbatimModuleSyntax`, so use `import type` for type-only imports.

```json
{
  "extends": "@alexey-gara/ag-eslint-ts/tsconfig.json",
  "include": ["src/**/*.ts", "src/**/*.tsx"]
}
```

## Verify and inspect

- `pnpm test` exercises the default rules, architecture, compiler diagnostics and style fixes. Style fixtures check that a second pass does not edit the text.
- `pnpm inspect-eslint` and `pnpm inspect-style` open the default and standalone ESLint Config Inspectors.
- Pull requests build both inspectors. The release workflow publishes the [default rules](https://alexeygara.github.io/ag-eslint-ts/rules/) on GitHub Pages and adds the AG-style inspector under `/ag-eslint-ts/style/rules/`.
- [Shared checks](.eslint-rules.json), [architecture boundaries](architecture-rules.json) and [code style](code-style.mjs) can be overridden in later flat config entries.

## License

[MIT](LICENSE)

## TypeScript Configuration Overview

The shared compiler options are defined in `tsconfig.base.json` and `tsconfig.json`.

### Target & Environment

- `target`: `ES2020`
- `module`: `ESNext`
- `lib`: `ES2020`, `DOM`, `DOM.Iterable`
- `moduleResolution`: `node`

---

### Core Features

- Decorators enabled:
    - `experimentalDecorators`
    - `emitDecoratorMetadata`

- Optimized for bundlers:
    - `isolatedModules`
    - `moduleDetection: "force"`
    - `noEmit: true`

---

### Strictness

Strict mode is fully enabled:

- `strict`
- `strictNullChecks`
- `strictFunctionTypes`
- `strictBindCallApply`
- `strictPropertyInitialization`

---

### Safety Rules

- `noImplicitAny`
- `noImplicitThis`
- `noImplicitReturns`
- `noImplicitOverride`

---

### Code Quality

- `noUnusedLocals`
- `noUnusedParameters`
- `noFallthroughCasesInSwitch`
- `noPropertyAccessFromIndexSignature`

---

### Trade-offs / Relaxed Rules

These are intentionally less strict for better DX:

- `useUnknownInCatchVariables: false`
- `noUncheckedIndexedAccess: false`
- `exactOptionalPropertyTypes: false`

---

To inspect the fully resolved configuration, run:

```bash
npx tsc --showConfig
```
