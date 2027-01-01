// Check the default lint result against the flat consumer fixture.
// Run with pnpm test. The tests leave the fixture unchanged.
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

import { ESLint } from 'eslint';

const testDirectory = fileURLToPath(new URL('.', import.meta.url));
const consumerDirectory = join(testDirectory, 'fixtures', 'flat');
const eslint = new ESLint({
	cwd: consumerDirectory,
	overrideConfigFile: 'eslint.config.mjs',
});

test(`lints a flat consumer fixture`, async () => {
	const results = await eslint.lintFiles(['index.ts']);
	const messages = results.flatMap((result) => result.messages);

	assert.deepEqual(messages, []);
});
