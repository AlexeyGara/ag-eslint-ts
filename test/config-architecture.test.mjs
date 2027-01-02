// Check architecture boundaries against the flat consumer fixture.
// Run with pnpm test. The tests leave the fixture unchanged.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

import { ESLint } from 'eslint';
import flatArchitectureConfig from '../architecture.mjs';

const testDirectory = fileURLToPath(new URL('.', import.meta.url));
const consumerDirectory = join(testDirectory, 'fixtures', 'flat');
process.chdir(consumerDirectory);

const architectureRules = JSON.parse(
	readFileSync(join(testDirectory, '..', 'architecture-rules.json'), 'utf8'),
);
const architectureRuleIds = Object.keys(architectureRules).sort();
const violationFile = join(consumerDirectory, 'src', 'api', 'restricted-dependency.ts');

const standardEslint = new ESLint({
	cwd: consumerDirectory,
	overrideConfigFile: 'eslint.config.mjs',
});
const standaloneFlatEslint = new ESLint({
	cwd: consumerDirectory,
	overrideConfigFile: true,
	overrideConfig: [flatArchitectureConfig],
});

function assertArchitectureRules(messages, entrypoint) {
	const reportedRuleIds = new Set(messages.map(({ ruleId }) => ruleId));
	const missingRuleIds = architectureRuleIds.filter((ruleId) => !reportedRuleIds.has(ruleId));

	assert.deepEqual(
		missingRuleIds,
		[],
		`Expected all architecture rules to report through the ${entrypoint} entrypoint`,
	);
}

test('standalone preset exports every architecture rule', () => {
	assert.deepEqual(Object.keys(flatArchitectureConfig.rules).sort(), architectureRuleIds);
});

test(`default flat preset applies every architecture rule`, async () => {
	const resolvedConfig = await standardEslint.calculateConfigForFile(violationFile);
	const missingRuleIds = architectureRuleIds.filter(
		(ruleId) => !resolvedConfig.rules[ruleId],
	);
	assert.deepEqual(missingRuleIds, [], 'Default preset is missing architecture rules');

	const results = await standardEslint.lintFiles([violationFile]);
	assertArchitectureRules(
		results.flatMap(({ messages }) => messages),
		`default flat`,
	);
});

test('standalone flat architecture preset applies every architecture rule', async () => {
	const results = await standaloneFlatEslint.lintFiles([violationFile]);

	assertArchitectureRules(
		results.flatMap(({ messages }) => messages),
		'standalone flat',
	);
});
