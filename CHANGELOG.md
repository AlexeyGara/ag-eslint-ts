# Changelog

All notable changes to this project are documented here.

## [Unreleased]

## [2.0.0] - 2027-01-02 — TypeScript file naming and AG-style formatting

### Breaking changes

- Require ESLint 9 flat config and TypeScript 5. The default and architecture presets now use ESM only. See [Upgrading from 1.x](README.md#upgrading-from-1x).
- Replace `@alexey-gara/ag-eslint-ts/tsconfig.v5.json` with `@alexey-gara/ag-eslint-ts/tsconfig.json`. The shared config enables `verbatimModuleSyntax`.
- Update rule overrides from `@stylistic/ts/member-delimiter-style` to `@stylistic/member-delimiter-style`.
- Enable [`ag/typescript-file-name`](README.md#typescript-file-naming) by default for `.ts`, `.mts` and `.cts`. Existing projects may see new errors. Rename files and update imports manually, or set the rule to `off` in a later config entry.

### Added

- Check PascalCase filenames for public classes, enums and primary `as const` objects. Allow private helpers and directly related companion exports. Exported arrays alongside an enum or constant object must reference it in their values.
- Check kebab-case utility modules, including direct default arrow exports. Allow PascalCase and kebab-case test and spec names. Skip declaration files, TSX, tool configs and build directories.
- Export [AG-style](README.md#ag-style-formatting) through `@alexey-gara/ag-eslint-ts/code-style`. Run `eslint --fix` on JavaScript, TypeScript, JSX and TSX without an editor or a TypeScript project. The preset sorts imports, aligns declarations, wraps expressions and respects `@formatter:off` and `@formatter:on`.
- Keep Prettier enabled by default. Applying AG-style last disables `prettier/prettier` for supported files while retaining the default quality checks.

### Documentation and CI

- Link each README feature to its own examples, limits and setup instructions.
- Test ESLint 9 with TypeScript 5.0 and 5.9 on Node.js 22 and 24. Check that running formatting fixes twice produces the same result.
- Build separate Config Inspectors for the default and AG-style presets on pull requests and deploy both to GitHub Pages on release.

## [1.2.3] - 2026-12-27 — ESLint 9 peer compatibility

### Fixed

- Update `@stylistic/eslint-plugin-ts` to `^3.1.0` so ESLint 9 consumers can install with strict peer checks while ESLint 8 legacy configs remain supported.

### CI

- Build the ESLint Config Inspector on pull requests using the same action as GitHub Pages ([PR #18](https://github.com/AlexeyGara/ag-eslint-ts/pull/18)).
- Enforce strict peer checks across the ESLint and TypeScript matrix and when installing dependencies for the Config Inspector.

## [1.2.2] - 2026-12-20 — Restore reproducible GitHub Pages builds

### Fixed

- Restore the complete pnpm lockfile so GitHub Actions can install dependencies and publish the ESLint rules page from the release tag.

## [1.2.1] - 2026-12-20 — Automatic ESLint rules page deployment

### Changed

- Rebuild and publish the ESLint Config Inspector on GitHub Pages after every published GitHub release ([PR #11](https://github.com/AlexeyGara/ag-eslint-ts/pull/11)).

### Fixed

- Build the site under the repository's base URL and include a static entry point for direct visits to the rules page.

## [1.2.0] - 2026-12-19 — Additional ESLint warnings, TypeScript lint tests, and branch-aware CI

### Added
- Add four warning-level ESLint rules: `no-extend-native`, `no-undef-init`, `no-undefined`, and `no-extra-parens` ([PR #7](https://github.com/AlexeyGara/ag-eslint-ts/pull/7)).
- Add behavior tests for every compiler option in the `Linting` section of `tsconfig.base.json`, including `importsNotUsedAsValues` and `verbatimModuleSyntax` ([PR #4](https://github.com/AlexeyGara/ag-eslint-ts/pull/4)).

### Changed
- Run verification for pull requests targeting `develop` or `main`, and for pushes to either branch.
- Publish only on published releases and require the release commit to be reachable from `main` ([PR #8](https://github.com/AlexeyGara/ag-eslint-ts/pull/8)).


## [1.1.0] - 2026-12-17 — Architecture presets, TypeScript compatibility, and reusable CI

Changes merged in [PR #1](https://github.com/AlexeyGara/ag-eslint-ts/pull/1) on 2026-12-16.

### Added

- Add a dedicated architecture rules file and an `/architecture` package export for flat and legacy ESLint configs.
- Include architecture restrictions in the default presets. These cover restricted imports, Pixi.js submodule access, and dependency direction between source layers.
- Add flat and legacy consumer fixtures, rule-level tests for every non-architecture ESLint rule, and architecture rule tests for both config formats.
- Add `tsconfig.base.json` for shared compiler options and `tsconfig.v5.json` for TypeScript 5+ with `verbatimModuleSyntax`.

### Changed

- Declare peer support for ESLint `^8.57.1 || ^9.0.0` and TypeScript `>=4.9.5 <6.0.0`.
- Keep `tsconfig.json` compatible with TypeScript 4.9 and retain `importsNotUsedAsValues: "error"`; document that TypeScript 5+ consumers should extend `tsconfig.v5.json`.
- Add `eslint-plugin-prettier/recommended` to the default flat and legacy ESLint presets.
- Export and include the architecture and TypeScript config files in the published package.
- Update README setup instructions for ESLint 8/9, the architecture preset, and TypeScript version-specific configs.

### CI and release

- Add reusable `verify.yml`, run it on pull requests and pushes to `main`, and call it from the release workflow.
- Verify ESLint 8 with TypeScript 4.9/5.9 in legacy mode and ESLint 9 with TypeScript 4.9/5.9 in flat-config mode. Validate TypeScript config resolution, lint consumer fixtures, and check package contents with `npm pack --dry-run`.
- Restrict publishing to published releases, require verification to pass first, and accept release tags with or without a leading `v`.
- Scope workflow permissions to each job and retain `id-token: write` for npm publishing.

### Fixed

- Correct the `serve` script path to `.eslint-config-inspector`.
- Remove the config's hard-coded TypeScript project root so it can resolve project settings from consuming repositories.
