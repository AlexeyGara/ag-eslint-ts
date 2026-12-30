// Enforce shared TypeScript entity and utility filenames using ESLint's physical file path.
// This rule is registered by the package's Flat Config; it does not rename files.

import { basename } from 'node:path';

const utilityName = /^[a-z0-9]+(?:-[a-z0-9]+)*(?:\.test)?\.ts$/;
const className = /^[A-Z][A-Za-z0-9]*$/;

function isTopLevelDeclaration(node) {
	return node.parent.parent.type === 'Program' || node.parent.parent.type === 'ExportNamedDeclaration';
}

function isConstObject(node) {
	while (node?.type === 'TSSatisfiesExpression') {
		node = node.expression;
	}

	return (
		(node?.type === 'TSAsExpression' || node?.type === 'TSTypeAssertion') &&
		node.expression.type === 'ObjectExpression' &&
		node.typeAnnotation.type === 'TSTypeReference' &&
		node.typeAnnotation.typeName.type === 'Identifier' &&
		node.typeAnnotation.typeName.name === 'const'
	);
}

export default {
	meta: {
		type: 'suggestion',
		docs: {
			description: 'Use entity names or kebab-case for TypeScript implementation filenames.',
		},
		schema: [],
		messages: {
			entityName: 'Name this file {{name}}.ts to match its primary declaration.',
			anonymousClass: 'Give the class a name and use it as the filename.',
			className: 'Use a PascalCase class name and matching filename.',
			multipleEntities: 'Define only one class, enum, or as const object per file.',
			utility: 'Use kebab-case for a non-entity TypeScript module.',
		},
	},
	create(context) {
		const file = basename(context.physicalFilename);
		if (file === '<input>' || file === '<text>') return {};

		let primaryCount = 0;

		function checkEntity(node, name, isClass = false) {
			if (++primaryCount > 1) {
				context.report({ node, messageId: 'multipleEntities' });
			}

			if (isClass && !name) {
				context.report({ node, messageId: 'anonymousClass' });
			} else if (isClass && !className.test(name)) {
				context.report({ node, messageId: 'className' });
			} else if (name && file !== `${name}.ts`) {
				context.report({ node, messageId: 'entityName', data: { name } });
			}
		}

		return {
			'ClassDeclaration, ClassExpression'(node) {
				const name = node.id?.name ??
					(node.parent.type === 'VariableDeclarator' && node.parent.id.name);
				checkEntity(node, name, true);
			},
			TSEnumDeclaration(node) {
				checkEntity(node, node.id.name);
			},
			VariableDeclarator(node) {
				if (node.parent.kind === 'const' && node.id.type === 'Identifier' &&
					isTopLevelDeclaration(node) && isConstObject(node.init)) {
					checkEntity(node, node.id.name);
				}
			},
			'Program:exit'(node) {
				// Check every non-entity, including an inline default export with no
				// named function or variable declaration and type-only modules.
				if (primaryCount === 0 && !utilityName.test(file)) {
					context.report({ node, messageId: 'utility' });
				}
			},
		};
	},
};
