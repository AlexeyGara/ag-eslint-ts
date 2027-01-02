// Sort named imports and adjacent module declarations for the style preset.
// Keep side-effect imports, comments and user-defined groups in place.
export default {
	meta: { type: 'layout', fixable: 'code', schema: [] },
	create(context) {
		const source = context.sourceCode;
		function sort(nodes, name) {
			if(nodes.length < 2) return;
			const sorted = [...nodes].sort((a, b) => name(a).localeCompare(name(b), 'en'));
			if(sorted.every((item, index) => item === nodes[index])) return;
			context.report({
				node: nodes[0], message: 'Sort imports alphabetically within this group.',
				fix: fixer => nodes.map((node, i) => fixer.replaceText(node, source.getText(sorted[i]))),
			});
		}
		return {
			Program(node) {
				let group = [];
				function flush() {
					sort(group, item => item.source.value);
					group = [];
				}
				for(const item of node.body) {
					if(item.type !== 'ImportDeclaration' || !item.specifiers.length) {
						flush();
						continue;
					}
					const named = item.specifiers.filter(s => s.type === 'ImportSpecifier');
					if(!source.getCommentsInside(item).length) {
						sort(named, s => s.imported.name ?? s.imported.value);
					}
					if(source.getCommentsBefore(item).length || source.getCommentsAfter(item).length
						|| source.getCommentsInside(item).length) {
						flush();
						continue;
					}
					const last = group.at(-1);
					if(last && item.loc.start.line > last.loc.end.line + 1) flush();
					group.push(item);
				}
				flush();
			},
		};
	},
};
