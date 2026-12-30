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

---

## Features

- ✅ Preconfigured **ESLint** rules
- ✅ Ready-to-use **TypeScript** setup
- ✅ Integrated **Prettier**
- ✅ Supports **Flat Config (ESLint v9)**
- ✅ Backward compatibility with **ESLint v8**
- ✅ Works with `pnpm` monorepos

[🔗 Explore ESLint configuration and rules](https://alexeygara.github.io/ag-eslint-ts/)

---

## Installation

> [!TIP]
> Recommended for **ESLint v9 (Flat Config)** and **TypeScript v5.x**:

```bash
pnpm add -D @alexey-gara/ag-eslint-ts eslint@9 'typescript@^5' prettier
```

For older IDEs that do **not support ESLint v9 (Flat Config)** and/or **TypeScript 5.x**
_(e.g., IDEA 2022.2 and earlier)_:

```bash
pnpm add -D @alexey-gara/ag-eslint-ts eslint@8.57.1 typescript@4.9.5 prettier@3.5.3
```

---

## Usage

### ESLint Setup

#### Modern (Flat Config, ESLint v9)

Create `eslint.config.mjs` in the root of your project (next to `package.json`):

```js
import agConfig from '@alexey-gara/ag-eslint-ts';

export default [
  ...agConfig,
  {
    rules: {
      // your custom rules here
    }
  }
];
```

#### TypeScript file naming

The standard Flat Config includes `ag/typescript-file-name` for `.ts` implementation files.

- Class files must contain one PascalCase class and match its name.
- Enum and top-level `as const` object files must contain one primary declaration and match its name. Companion types and derived ordering arrays may remain alongside it.
- Non-entity modules (including type-only modules and direct `export default` arrow functions) use kebab-case. Utility test filenames may end in `.test.ts`.

| File contents | ✅ Correct filename | ❌ Incorrect filename |
| --- | --- | --- |
| `export class GameLoop {}` | `GameLoop.ts` | `game-loop.ts` |
| `export default (): number => 42;` | `format-time.ts` | `FormatTime.ts` |

Declaration (`.d.ts`) and TSX files are excluded. This custom rule is available in Flat Config only. The ESLint v8 legacy preset is unchanged.

**Disable the rule**

To opt out of the filename convention, override the rule in the final Flat Config entry:

```js
import agConfig from '@alexey-gara/ag-eslint-ts';

export default [
  ...agConfig,
  {
    rules: {
      'ag/typescript-file-name': 'off',
    },
  },
];
```

#### Architecture restrictions

The Pixi and `src`-layer restrictions are included in the standard `agConfig`. IntelliJ IDEA receives them through the project ESLint configuration; it does not load `architecture-rules.json` directly.

If you use a different flat config, add the architecture preset to that config:

```js
import otherConfig from './eslint-base.mjs';
import agArchitecture from '@alexey-gara/ag-eslint-ts/architecture';

export default [
  ...otherConfig,
  agArchitecture,
];
```

---

#### Legacy (ESLint v8)

For older IDEs without Flat Config support:

Create `.eslintrc.cjs`:

```js
module.exports = {
  extends: [
    require.resolve('@alexey-gara/ag-eslint-ts')
  ],
  parserOptions: {
    tsconfigRootDir: __dirname,
  },
  root: true,
  rules: {
    // your custom rules here
  }
};
```

The standard legacy config includes architecture restrictions by default. If you use a different legacy config, add `@alexey-gara/ag-eslint-ts/architecture` to its `extends` list.

---

### pnpm Compatibility

Before installing dependencies, create a `.npmrc` file in your project root:

```ini
public-hoist-pattern[]=*eslint*
public-hoist-pattern[]=*prettier*
```

> [!NOTE]
> `pnpm` stores dependencies (like `eslint-plugin-import`) inside a virtual store.  
> This configuration ensures ESLint can properly resolve plugins.

---

### TypeScript Setup

> [!WARNING]
> For TypeScript 5+, extend `@alexey-gara/ag-eslint-ts/tsconfig.v5.json`, not `tsconfig.json`. The legacy config retains `importsNotUsedAsValues` for TypeScript 4.9; TypeScript 5.5+ ignores that option.
>
> After support for TypeScript 4.9 is dropped, rename `tsconfig.v5.json` to `tsconfig.json` and remove the legacy config.

For TypeScript 5+:

```json
{
  "extends": "@alexey-gara/ag-eslint-ts/tsconfig.v5.json",
  "compilerOptions": {
    // your project's TypeScript compiler options
  },
  "include": [
    // files to include
  ],
  "exclude": [
    // files and folders to exclude
  ]
}
```

For TypeScript 4.9, use `@alexey-gara/ag-eslint-ts/tsconfig.json` in the `extends` field instead.

---

## Example

Minimal project setup:

```bash
pnpm add -D @alexey-gara/ag-eslint-ts eslint@9 'typescript@^5' prettier
```

`eslint.config.mjs`:

```js
import agConfig from '@alexey-gara/ag-eslint-ts';

export default agConfig;
```

---

## FAQ

### Why do I need `.npmrc`?

Because `pnpm` isolates dependencies.  
Without hoisting, ESLint may fail to find plugins like `eslint-plugin-import`.

---

### Does this work with monorepos?

Yes.  
This config is designed to work well with `pnpm` workspaces and monorepos.

---

### Can I override rules?

Absolutely:

```js
export default [
  ...agConfig,
  {
    rules: {
      'no-console': 'warn'
    }
  }
];
```

---

### Do I need Prettier separately?

Yes — Prettier is included in the setup but must still be installed as a dependency.

---

## License

[MIT](https://github.com/AlexeyGara/ag-eslint-ts/blob/main/LICENSE)

---

## ESLint Rules Overview

This configuration extends multiple rule sets and plugins and is based on:
- `typescript-eslint` recommended rules
- `eslint-plugin-import`
- `@stylistic/eslint-plugin-ts`
- Base rules: [.eslint-rules.json](https://github.com/AlexeyGara/ag-eslint-ts/blob/main/.eslint-rules.json)
- Architecture restrictions: [architecture-rules.json](https://github.com/AlexeyGara/ag-eslint-ts/blob/main/architecture-rules.json)
- Inspect all rules: [configuration site](https://alexeygara.github.io/ag-eslint-ts/rules)

To see the full resolved list of rules used in your project, run:

```bash
npx eslint --print-config index.ts
```

> Replace `index.ts` with any file from your project.

## TypeScript Configuration Overview

This package provides strict shared compiler options and version-specific TypeScript presets.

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
