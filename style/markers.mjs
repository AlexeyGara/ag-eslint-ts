// Pair ESLint's synchronous lint and postprocess phases for each physical file.
// The layout rule uses parsed comments so marker-like strings never hide diagnostics.
const files = new Map();

function commentRanges(source) {
	const ranges = [];
	let start;
	for(const comment of source.getAllComments()) {
		const tag = comment.value.trim();
		if(tag === '@formatter:off') start ??= comment.range[0];
		if(tag === '@formatter:on' && start !== undefined) {
			ranges.push([start, comment.range[1]]);
			start = undefined;
		}
	}
	if(start !== undefined) ranges.push([start, source.text.length]);

	return ranges;
}

// Read fences independently so disabling column alignment never unprotects code.
export const formatterTags = {
	meta: { type: 'layout', schema: [] },
	create(context) {
		const layout = files.get(context.physicalFilename);
		if(layout) {
			layout.source = context.sourceCode;
			layout.ranges = commentRanges(context.sourceCode);
		}
		return {};
	},
};

function alignment() {
	return { aligned: new Set(), padded: new Set() };
}

export function alignmentFor(context) {
	return files.get(context.physicalFilename) ?? alignment();
}

export default {
	meta: { name: 'ag-style/formatter-tags' },
	supportsAutofix: true,
	preprocess(text, filename) {
		files.set(filename, { ranges: [], ...alignment() });
		return [text];
	},
	postprocess([messages], filename) {
		const entry = files.get(filename);
		files.delete(filename);
		if(!entry) return messages;
		const { source, ranges, aligned, padded } = entry;
		return messages.filter(message => {
			const { ruleId, fix, line, column } = message;
			if(!ruleId) return true;
			// Alignment under the first argument takes precedence over a fixed tab step.
			if(ruleId === '@stylistic/indent' && aligned.has(line)) return false;
			if(ruleId === '@stylistic/no-multi-spaces' && padded.has(fix?.range[0])) return false;
			if(!ranges.length) return true;
			const offset = source.getIndexFromLoc({ line, column: column - 1 });
			const [from, to] = fix?.range ?? [offset, offset];
			if(!ranges.some(([a, b]) => (offset >= a && offset <= b) || (from <= b && to >= a))) return true;
			// Keep unrelated quality diagnostics, but never let their fixes cross a fence.
			if(/^(?:@stylistic\/|ag-style\/|curly$)/.test(ruleId)) return false;
			delete message.fix;
			return true;
		});
	},
};
