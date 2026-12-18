/*
 * Legacy eslintrc config for ESLint v8 and IDEs without Flat Config support.
 * ESLint v9 defaults to Flat Config; legacy consumers must opt into eslintrc.
 */

const rules = {
	...require('./.eslint-rules.json'),
	...require('./architecture-rules.json'),
};

module.exports = function () {
	return {
		parser: '@typescript-eslint/parser',
		parserOptions: {
			projectService: true,
			createDefaultProgram: false,
			ecmaVersion: "latest",
			sourceType: "module"
		},
		plugins: [
			'@typescript-eslint',
			'@stylistic/ts',
			//'jest'
		],
		extends: [
			'plugin:import/recommended',
			'plugin:import/typescript',
			'plugin:@typescript-eslint/recommended',
			'plugin:prettier/recommended',
			//'plugin:jest/recommended'
		],
		settings: {
			'import/resolver': {
				typescript: {
					alwaysTryTypes: true,
					project: './tsconfig.json'
				}
			}
		},
		env: {
			//"jest/globals": true
		},
		ignorePatterns: [
			"dist",
			"build/",
			"temp/",
			//"src/_global-init_",
			"node_modules/",
			"vite.config.ts"
		],
		rules
	}
}();
