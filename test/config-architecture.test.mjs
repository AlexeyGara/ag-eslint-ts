import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

import { ESLint } from 'eslint';
import flatArchitectureConfig from '../architecture.mjs';

const require = createRequire(import.meta.url);
const legacyArchitectureConfig = require('../architecture.cjs');

const configType = process.env.TEST_CONFIG ?? 'flat';
assert.ok(['flat', 'legacy'].includes(configType), `Unknown TEST_CONFIG: ${configType}`);

const testDirectory = fileURLToPath(new URL('.', import.meta.url));
const consumerDirectory = join(testDirectory, 'fixtures', configType);
process.chdir(consumerDirectory);

const architectureRules = JSON.parse(
	readFileSync(join(testDirectory, '..', 'architecture-rules.json'), 'utf8'),
);
const architectureRuleIds = Object.keys(architectureRules).sort();
const violationFile = join(consumerDirectory, 'src', 'api', 'restricted-dependency.ts');

const standardEslint = new ESLint({
	cwd: consumerDirectory,
	...(configType === 'flat' ? { overrideConfigFile: 'eslint.config.mjs' } : {}),
});
const standaloneFlatEslint =
	configType === 'flat'
		? new ESLint({
				cwd: consumerDirectory,
				overrideConfigFile: true,
				overrideConfig: [flatArchitectureConfig],
			})
		: null;

function assertArchitectureRules(messages, entrypoint) {
	const reportedRuleIds = new Set(messages.map(({ ruleId }) => ruleId));
	const missingRuleIds = architectureRuleIds.filter((ruleId) => !reportedRuleIds.has(ruleId));

	assert.deepEqual(
		missingRuleIds,
		[],
		`Expected all architecture rules to report through the ${entrypoint} entrypoint`,
	);
}

test('standalone CJS and ESM presets export every architecture rule', () => {
	assert.deepEqual(
		Object.keys(legacyArchitectureConfig.rules).sort(),
		architectureRuleIds,
	);
	assert.deepEqual(
		Object.keys(flatArchitectureConfig.rules).sort(),
		architectureRuleIds,
	);
	assert.ok(legacyArchitectureConfig.plugins.includes('import'));
});

test(`default ${configType} preset applies every architecture rule`, async () => {
	const resolvedConfig = await standardEslint.calculateConfigForFile(violationFile);
	const missingRuleIds = architectureRuleIds.filter(
		(ruleId) => !resolvedConfig.rules[ruleId],
	);
	assert.deepEqual(missingRuleIds, [], 'Default preset is missing architecture rules');

	const results = await standardEslint.lintFiles([violationFile]);
	assertArchitectureRules(
		results.flatMap(({ messages }) => messages),
		`default ${configType}`,
	);
});

if (configType === 'flat') {
	test('standalone flat architecture preset applies every architecture rule', async () => {
		const results = await standaloneFlatEslint.lintFiles([violationFile]);

		assertArchitectureRules(
			results.flatMap(({ messages }) => messages),
			'standalone flat',
		);
	});
}
