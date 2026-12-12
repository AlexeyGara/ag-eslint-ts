module.exports = {
	root: true,
	parserOptions: {
		tsconfigRootDir: __dirname,
	},
	extends: [
		require.resolve('../../../index.cjs'),
		require.resolve('../../../architecture.cjs'),
	],
};
