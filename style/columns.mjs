// Align multiline expressions in both languages and group TS assignment and import columns.
// The code-style preset uses tab stops of four and space padding for the remaining columns.
import { alignmentFor } from './markers.mjs';

export default {
	meta: { type: 'layout', fixable: 'whitespace', schema: [] },
	create(context) {
		const ts = /\.[cm]?tsx?$/i.test(context.filename);
		const { aligned, padded } = alignmentFor(context);
		const source = context.sourceCode;
		function align(nodes) {
			if(!ts) return;
			let rows = [];
			function flush() {
				if(rows.length) {
					const width = rows.reduce((max, row) => Math.max(max, row.width), 0);
					for(const row of rows) {
						const spaces = ' '.repeat(width - row.width + 1);
						padded.add(row.range[0]);
						if(source.text.slice(...row.range) === spaces) continue;
						context.report({
							node: row.token, message: 'Align consecutive declarations.',
							fix: fixer => fixer.replaceTextRange(row.range, spaces),
						});
					}
				}
				rows = [];
			}
			for(const statement of nodes) {
				let node = statement.declaration ?? statement;
				if(node.type === 'VariableDeclaration') node = node.declarations[0];
				let token;
				if(node.type === 'ImportDeclaration' && node.specifiers.length) {
					token = source.getTokenBefore(node.source);
				}
				else if(node.type === 'VariableDeclarator' && node.init) {
					token = source.getFirstTokenBetween(node.id, node.init, t => t.value === '=');
				}
				else if(node.type === 'PropertyDefinition' && node.value) {
					token = source.getTokenBefore(node.value);
					if(token.value !== '=') token = null;
				}
				if(!token || statement.loc.start.line !== statement.loc.end.line || token.loc.start.line !== statement.loc.start.line) {
					flush();
					continue;
				}
				const prev = source.getTokenBefore(token);
				const range = [prev.range[1], token.range[0]];
				if(/[^ \t]/.test(source.text.slice(...range))) {
					flush();
					continue;
				}
				const last = rows.at(-1);
				if(last && (last.token.value !== token.value || last.token.loc.start.line + 1 !== token.loc.start.line)) flush();
				const prefix = source.lines[token.loc.start.line - 1].slice(0, prev.loc.end.column);
				rows.push({ token, range, width: prefix.replace(/\t/g, '    ').length });
			}
			flush();
		}
		function alignList(items) {
			const first = items[0];
			if(!first || items.length < 2) return;
			const { line, column } = first.loc.start;
			const prefix = source.lines[line - 1].slice(0, column);
			const width = prefix.replace(/\t/g, '    ').length;
			// Prefer a normal continuation indent to a column beyond the right margin.
			if(width > 80) return;
			const indent = '\t'.repeat(Math.floor(width / 4)) + ' '.repeat(width % 4);
			for(const item of items.slice(1)) {
				if(!item || item.loc.start.line === line) continue;
				const leading = source.lines[item.loc.start.line - 1].slice(0, item.loc.start.column);
				if(/\S/.test(leading)) continue;
				aligned.add(item.loc.start.line);
				if(leading === indent) continue;
				const end = item.range[0];
				context.report({
					node: item, message: 'Align the continuation with the first item.',
					fix: fixer => fixer.replaceTextRange([end - leading.length, end], indent),
				});
			}
		}

		function binary(node) {
			// Visit the left spine once. Nested groups keep their own anchor.
			if(['BinaryExpression', 'LogicalExpression'].includes(node.parent.type) && node.parent.left === node) return;
			const parts = [];
			while(node.type === 'BinaryExpression' || node.type === 'LogicalExpression') {
				parts.push(node.right);
				node = node.left;
			}
			alignList([node, ...parts.reverse()]);
		}

		return {
			'BinaryExpression, LogicalExpression': binary,
			ConditionalExpression: node => alignList([node.test, node.consequent, node.alternate]),
			'FunctionDeclaration, FunctionExpression, ArrowFunctionExpression, TSDeclareFunction, TSMethodSignature, TSFunctionType': node => alignList(node.params),
			'CallExpression, NewExpression': node => alignList(node.arguments),
			'ArrayExpression, ArrayPattern': node => alignList(node.elements),
			'ClassDeclaration, ClassExpression': node => alignList(node.implements ?? []),
			TSInterfaceDeclaration: node => alignList(node.extends),
			'TSUnionType, TSIntersectionType': node => alignList(node.types),
			ForStatement: node => alignList([node.init, node.test, node.update]),
			'Program, BlockStatement, ClassBody': node => align(node.body),
			VariableDeclaration(node) {
				if(node.declarations.length > 1) align(node.declarations);
			},
		};
	},
};
