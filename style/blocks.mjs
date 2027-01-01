// Apply AG-style statement boundaries and the JS-only conditional brace policy.
// Loaded by the code-style preset. Fixes preserve comments between tokens.
export default {
	meta: { type: 'layout', fixable: 'code', schema: [] },
	create(context) {
		const source = context.sourceCode;
		const ts = /\.[cm]?tsx?$/i.test(context.filename);

		function gap(left, right, whitespace, message) {
			if(!left || !right) return;
			const range = [left.range[1], right.range[0]];
			const old = source.text.slice(...range);
			if(old === whitespace || /\S/.test(old)) return;
			if(whitespace === '\n' && old.includes('\n')) return;
			context.report({ node: right, message, fix: fixer => fixer.replaceTextRange(range, whitespace) });
		}

		function wrap(body) {
			if(body.type === 'BlockStatement' || body.type === 'FunctionDeclaration') return;
			context.report({
				node: body,
				message: 'Enclose this conditional branch in braces.',
				fix: fixer => [
					fixer.insertTextBefore(body, '{\n'),
					fixer.insertTextAfter(body, '\n}'),
				],
			});
		}

		function nextLine(block) {
			if(block.type !== 'BlockStatement') return;
			gap(block, source.getTokenAfter(block), '\n', 'Start the continuation keyword on a new line.');
		}

		function separate(body) {
			const declaration = n => /^(?:ClassDeclaration|FunctionDeclaration|TSInterfaceDeclaration|TSMethodSignature)$/.test((n.declaration ?? n).type);
			for(let i = 1; i < body.length; i++) {
				const prev = body[i - 1];
				const item = body[i];
				const blank = declaration(prev) || declaration(item);
				const lines = item.loc.start.line - prev.loc.end.line;
				if(!lines || (blank && lines === 1)) {
					gap(prev, item, blank ? '\n\n' : '\n', 'Separate adjacent declarations or statements.');
				}
			}
		}

		return {
			Program(node) {
				separate(node.body);
				for(const comment of source.getAllComments()) {
					if(comment.type !== 'Line' || !/^[\p{L}\p{N}]/u.test(comment.value)) continue;
					if(/^(?:eslint|istanbul|c8|global|exported|prettier-ignore)\b/.test(comment.value)) continue;
					context.report({
						node: comment, message: 'Add a space after the line comment marker.',
						fix: fixer => fixer.insertTextAfterRange([comment.range[0], comment.range[0] + 2], ' '),
					});
				}
			},
			BlockStatement(node) {
				separate(node.body);
				if(!/^(?:BlockStatement|Program|SwitchCase|LabeledStatement|StaticBlock|WithStatement)$/.test(node.parent.type)) {
					gap(source.getTokenBefore(node), node, ' ', 'Keep the opening brace on the header line.');
				}
			},
			'ClassBody, TSInterfaceBody'(node) {
				gap(source.getTokenBefore(node), node, ' ', 'Keep the opening brace on the header line.');
				separate(node.body);
			},
			TSTypeLiteral(node) {
				if(node.loc.start.line !== node.loc.end.line) separate(node.members);
			},
			IfStatement(node) {
				if(!ts) {
					wrap(node.consequent);
					if(node.alternate && node.alternate.type !== 'IfStatement') wrap(node.alternate);
				}
				if(node.alternate) nextLine(node.consequent);
			},
			DoWhileStatement(node) {
				nextLine(node.body);
			},
			TryStatement(node) {
				if(node.handler) nextLine(node.block);
				if(node.finalizer) {
					const block = node.handler?.body ?? node.block;
					if(ts) nextLine(block);
					else gap(block, source.getTokenAfter(block), ' ', 'Keep finally on the closing brace line.');
				}
			},
		};
	},
};
