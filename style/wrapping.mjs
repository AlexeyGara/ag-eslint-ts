// Break long expressions at AST delimiters for eslint --fix.
// Never split a token, move a comment, or introduce a newline after return or throw.
const limit = 120;

export default {
	meta: { type: 'layout', fixable: 'whitespace', schema: [] },
	create(context) {
		const source = context.sourceCode;
		const ts = /\.[cm]?tsx?$/i.test(context.filename);
		const long = new Set();
		for(const [i, line] of source.lines.entries()) {
			if(line.replace(/\t/g, '    ').length > limit) long.add(i + 1);
		}

		function split(left, right, force = false) {
			if(!left || !right || left.loc.end.line !== right.loc.start.line) return;
			if(!force && !long.has(right.loc.start.line)) return;
			const range = [left.range[1], right.range[0]];
			if(/\S/.test(source.text.slice(...range))) return;
			context.report({
				node: right, message: 'Wrap at a structural boundary.',
				fix: fixer => fixer.replaceTextRange(range, '\n'),
			});
		}

		function list(items, force = false) {
			for(const item of items) {
				if(!item) continue;
				const prev = source.getTokenBefore(item);
				if(prev?.value === ',') split(prev, item, force);
			}
		}

		function afterOperator(node, right) {
			const operator = source.getFirstTokenBetween(node.left ?? node.test, right,
				token => token.value === node.operator || token.value === '?' || token.value === ':');
			if(operator) split(operator, source.getTokenAfter(operator));
		}

		return {
			'FunctionDeclaration, FunctionExpression, ArrowFunctionExpression, TSDeclareFunction, TSMethodSignature, TSFunctionType': node => list(node.params),
			'CallExpression, NewExpression': node => list(node.arguments),
			'ArrayExpression, ArrayPattern': node => list(node.elements),
			'ObjectExpression, ObjectPattern': node => list(node.properties),
			'ClassDeclaration, ClassExpression': node => list(node.implements ?? []),
			TSInterfaceDeclaration: node => list(node.extends),
			TSEnumBody: node => list(node.members),
			VariableDeclaration: node => list(node.declarations),
			ImportDeclaration(node) {
				const named = node.specifiers.filter(s => s.type === 'ImportSpecifier');
				list(named, ts && named.length > 1);
			},
			'ExportNamedDeclaration': node => list(node.specifiers),
			'BinaryExpression, LogicalExpression': node => afterOperator(node, node.right),
			ConditionalExpression(node) {
				afterOperator(node, node.consequent);
				const colon = source.getFirstTokenBetween(node.consequent, node.alternate, t => t.value === ':');
				if(colon) split(colon, source.getTokenAfter(colon));
			},
			'TSUnionType, TSIntersectionType'(node) {
				for(const type of node.types.slice(1)) {
					const op = source.getTokenBefore(type);
					if(op.value === '|' || op.value === '&') split(op, type);
				}
			},
			MemberExpression(node) {
				if(node.computed || node.object.type !== 'CallExpression') return;
				const dot = source.getTokenBefore(node.property);
				if(dot.value === '.' || dot.value === '?.') split(source.getTokenBefore(dot), dot);
			},
			ForStatement(node) {
				if(!node.test || !node.update) return;
				for(const part of [node.test, node.update]) {
					const separator = source.getTokenBefore(part);
					if(separator.value === ';') split(separator, part);
				}
			},
			'AssignmentExpression, VariableDeclarator'(node) {
				const value = node.init ?? node.right;
				if(!value) return;
				const op = source.getFirstTokenBetween(node.id ?? node.left, value,
					token => token.value === (node.operator ?? '='));
				if(!op) return;
				const prev = source.getTokenBefore(op);
				const next = source.getTokenAfter(op);
				if(prev.loc.end.line === op.loc.start.line && op.loc.end.line !== next.loc.start.line) {
					const range = [prev.range[1], next.range[0]];
					const withoutOp = source.text.slice(range[0], op.range[0]) + source.text.slice(op.range[1], range[1]);
					if(!/\S/.test(withoutOp)) context.report({
						node: op, message: 'Put the assignment operator on the continuation line.',
						fix: fixer => fixer.replaceTextRange(range, '\n' + op.value + ' '),
					});
				}
				else if(ts) split(prev, op);
			},
		};
	},
};
