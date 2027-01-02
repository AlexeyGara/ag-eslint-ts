// Check TypeScript filenames and the declarations exported alongside the primary entity.
// The default flat preset reports diagnostics without renaming files or changing imports.
import { basename, extname } from 'node:path';

const kebabCase = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const pascalCase = /^[A-Z][A-Za-z0-9]*$/;
const testSuffix = /\.(?:test|spec)$/;

function toKebabCase(name) {
	return name.replace(/([A-Z]+)([A-Z][a-z])/g, '$1-$2')
		.replace(/([a-z0-9])([A-Z])/g, '$1-$2')
		.replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '').toLowerCase();
}

function wrapsExpression(node) {
	return node?.type === 'TSSatisfiesExpression' || node?.type === 'TSAsExpression' ||
		node?.type === 'TSTypeAssertion' || node?.type === 'TSNonNullExpression';
}

function unwrap(node) {
	while (wrapsExpression(node)) node = node.expression;
	return node;
}

function isConstObject(node) {
	while (node?.type === 'TSSatisfiesExpression') node = node.expression;
	return (node?.type === 'TSAsExpression' || node?.type === 'TSTypeAssertion') &&
		node.typeAnnotation.type === 'TSTypeReference' && node.typeAnnotation.typeName.name === 'const' &&
		unwrap(node.expression).type === 'ObjectExpression';
}

function entityKind(node) {
	if (node.type === 'ClassDeclaration' || node.type === 'ClassExpression') return 'class';
	if (node.type === 'TSEnumDeclaration') return 'enum';
	if (node.type !== 'VariableDeclarator' || node.id.type !== 'Identifier') return;
	if (unwrap(node.init)?.type === 'ClassExpression') return 'class';
	if (node.parent.kind === 'const' && isConstObject(node.init)) return 'object';
}

// Collect exports before inspecting declarations so export lists work in either order.
// Use local binding names even for renamed exports and separate default exports.
function moduleDeclarations(program, sourceCode) {
	const exported = new Map();
	const declarations = [];
	const forwarded = [];
	let hasExports = false;
	for (const statement of program.body) {
		const direct = statement.type === 'ExportNamedDeclaration' || statement.type === 'ExportDefaultDeclaration';
		if (direct || statement.type === 'ExportAllDeclaration' || statement.type === 'TSExportAssignment') {
			hasExports = true;
		}
		if (statement.type === 'ExportAllDeclaration' || (direct && statement.source)) {
			forwarded.push({ node: statement, name: statement.source.value });
			continue;
		}
		if (statement.type === 'ExportNamedDeclaration' && !statement.declaration) {
			for (const specifier of statement.specifiers) exported.set(specifier.local.name, specifier);
			continue;
		}
		let node = statement.declaration ?? statement;
		if (statement.type === 'ExportDefaultDeclaration' || statement.type === 'TSExportAssignment') {
			const value = unwrap(statement.expression ?? node);
			if (value.type === 'Identifier') {
				exported.set(value.name, value);
				continue;
			}
			if (value.type === 'ClassExpression') node = value;
			if (!node.id) {
				forwarded.push({ node, name: 'default' });
				continue;
			}
		}
		if (node.type === 'VariableDeclaration') {
			for (const item of node.declarations) {
				for (const variable of sourceCode.getDeclaredVariables(item)) {
					declarations.push({ node: item, name: variable.name, direct, kind: entityKind(item), variable });
				}
			}
		} else if (node.id?.type === 'Identifier') {
			const [variable] = sourceCode.getDeclaredVariables(node);
			declarations.push({ node, name: node.id.name, direct, kind: entityKind(node), variable });
		}
	}
	const visible = declarations.filter(item => item.direct || exported.has(item.name));
	// A separately exported import has no declaration in this module.
	for (const item of visible) exported.delete(item.name);
	for (const [name, node] of exported) forwarded.push({ name, node });
	return { visible: [...visible, ...forwarded], candidates: hasExports ? visible : declarations };
}

// Resolved references exclude property names, strings and shadowed identifiers.
function refersTo(variable, node, valueOnly = false) {
	return variable.references.some(ref => {
		const id = ref.identifier;
		if (!ref.isRead() || id.range[0] < node.range[0] || id.range[1] > node.range[1]) return false;
		if (!valueOnly) return true;
		// The parser considers "typeof Phase" a value reference even inside a type assertion.
		if (!ref.isValueReference) return false;
		for (let current = id; current !== node; current = current.parent) {
			if (current.type === 'TSTypeQuery') return false;
		}
		return true;
	});
}

function isCompanion(primary, node) {
	if (primary.kind === 'class') return false;
	if (node.type === 'TSTypeAliasDeclaration') return refersTo(primary.variable, node.typeAnnotation);
	if (node.type !== 'VariableDeclarator' || node.parent.kind !== 'const') return false;
	const value = unwrap(node.init);
	if (!value) return false;
	if (value.type === 'ObjectExpression' || value.type === 'ArrayExpression') {
		return refersTo(primary.variable, value, true);
	}
	return value.type === 'CallExpression' && value.callee.type === 'MemberExpression' &&
		value.callee.object.name === 'Object' && ['keys', 'values', 'entries'].includes(value.callee.property.name) &&
		refersTo(primary.variable, value, true);
}

function checkUtility(context, node, file, stem, extension) {
	const suffix = stem.match(testSuffix)?.[0] ?? '';
	const name = stem.slice(0, stem.length - suffix.length);
	if (kebabCase.test(name) || (suffix && pascalCase.test(name))) return;
	const expected = (toKebabCase(name) || 'module') + suffix + extension;
	context.report({ node, messageId: 'utility', data: { file, expected } });
}

function checkModule(context, program, file) {
	const extension = extname(file);
	const stem = basename(file, extension);
	const { visible, candidates } = moduleDeclarations(program, context.sourceCode);
	const entities = candidates.filter(item => item.kind);
	if (!entities.length || testSuffix.test(stem)) {
		checkUtility(context, program, file, stem, extension);
		return;
	}

	// Naming the file after a derived metadata object must not turn it into the primary entity.
	const match = entities.find(item => item.name === stem) ?? entities[0];
	const primary = match.kind === 'object'
		? entities.find(item => item !== match && isCompanion(item, match.node)) ?? match
		: match;
	const { node, name, kind } = primary;
	if (!pascalCase.test(name)) {
		context.report({ node, messageId: 'pascalCase', data: { name, kind, extension } });
	} else if (stem !== name) {
		context.report({ node, messageId: 'entityName', data: { file, kind, name, expected: name + extension } });
	}

	for (const item of visible) {
		if (item === primary || isCompanion(primary, item.node)) continue;
		if (item.kind) {
			const data = { name: item.name, expected: item.name + extension };
			context.report({ node: item.node, messageId: 'multipleEntities', data });
		} else {
			const data = { name: item.name, primary: name };
			context.report({ node: item.node, messageId: 'unrelatedExport', data });
		}
	}
}

export default {
	meta: {
		type: 'suggestion',
		docs: {
			description: 'Match TypeScript filenames to public entities and use kebab-case for utility modules.',
		},
		schema: [],
		messages: {
			entityName: "Rename '{{file}}' to '{{expected}}' to match {{kind}} '{{name}}'.",
			anonymousClass: 'Name this class. For a top-level class, use a matching PascalCase filename.',
			anonymousObject: 'Assign this as const object to a named PascalCase constant before exporting it.',
			pascalCase: "Use PascalCase for {{kind}} '{{name}}' and give the {{extension}} file the same name.",
			multipleEntities: "Move '{{name}}' to its own file '{{expected}}'.",
			unrelatedExport: "Move export '{{name}}' to a separate module or keep it private to '{{primary}}'.",
			utility: "Use kebab-case for '{{file}}'. Expected '{{expected}}'.",
		},
	},
	create(context) {
		const file = basename(context.physicalFilename);
		if (file === '<input>' || file === '<text>') return {};

		let unnamedDefault = false;
		return {
			'ClassDeclaration, ClassExpression'(node) {
				if (node.id) return;
				// A variable binding supplies a name for a class expression.
				let parent = node.parent;
				while (wrapsExpression(parent)) parent = parent.parent;
				if (parent.type === 'VariableDeclarator' && parent.id.type === 'Identifier') return;
				if (parent.type === 'ExportDefaultDeclaration') unnamedDefault = true;
				context.report({ node, messageId: 'anonymousClass' });
			},
			ExportDefaultDeclaration(node) {
				if (!isConstObject(node.declaration)) return;
				unnamedDefault = true;
				context.report({ node, messageId: 'anonymousObject' });
			},
			'Program:exit'(program) {
				if (!unnamedDefault) checkModule(context, program, file);
			},
		};
	},
};
