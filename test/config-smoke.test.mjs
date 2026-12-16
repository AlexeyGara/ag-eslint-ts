import assert from 'node:assert/strict';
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

test(`lints a ${configType} consumer fixture`, async () => {
	const results = await eslint.lintFiles(['index.ts']);
	const messages = results.flatMap((result) => result.messages);

	assert.deepEqual(messages, []);
});
