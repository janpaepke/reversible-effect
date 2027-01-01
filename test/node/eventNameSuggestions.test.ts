import { fileURLToPath } from 'node:url';
import { afterAll, describe, expect, test } from 'vitest';
import { API } from 'typescript/sync';

const file = fileURLToPath(new URL('eventNameSuggestions.virtual.ts', import.meta.url));

// snapshots stay open until the end, so that each one can reuse what TypeScript has already loaded
const api = new API();
afterAll(() => api.close());

/** The names an editor suggests while the cursor is at `|`. */
function getSuggestions(code: string): string[] {
	const source = `import { addReversibleEventListener } from '../../src';\n${code}`;
	const snapshot = api.createSnapshot({
		openFiles: [file],
		fileSystem: { kind: 'layer', files: { [file]: source.replace('|', '') } },
	});
	const project = snapshot.getDefaultProjectForFile(file);
	const completions = project?.languageService.getCompletionsAtPosition(file, source.indexOf('|'));
	return (completions?.entries ?? []).map(({ name }) => name).sort();
}

// Which overload TypeScript picks decides what editors suggest, without affecting what compiles.
describe.each([
	['a known target', 'window', (call: string) => call],
	['a generic target', 'target', (call: string) => `<T extends HTMLElement>(target: T) => ${call}`],
	['`this`', 'this', (call: string) => `class Custom extends HTMLElement { connectedCallback() { ${call} } }`],
])('suggests the same event names as natively for %s', (_, target, wrap) => {
	test.each([
		['while the listener is missing', ''],
		['in a complete call', ', () => {}'],
	])('%s', (__, listener) => {
		const native = getSuggestions(wrap(`${target}.addEventListener('|'${listener})`));
		expect(native).toContain('click');
		expect(getSuggestions(wrap(`addReversibleEventListener(${target}, '|'${listener})`))).toEqual(native);
	});
});

test('suggests nothing for a target without known events, as natively', () => {
	const declaration = 'declare const target: EventTarget;';
	expect(getSuggestions(`${declaration} target.addEventListener('|')`)).toEqual([]);
	expect(getSuggestions(`${declaration} addReversibleEventListener(target, '|')`)).toEqual([]);
});

describe.each([
	['a complete call', ')'],
	['an unclosed call', ''],
])('suggests the members of the listener argument in %s', (_, end) => {
	test('for its event, as natively', () => {
		const native = getSuggestions(`window.addEventListener('click', event => event.|${end}`);
		expect(native).toContain('clientX');
		expect(getSuggestions(`addReversibleEventListener(window, 'click', event => event.|${end}`)).toEqual(native);
	});
	test('for a listener object, without global names, as natively', () => {
		expect(getSuggestions(`window.addEventListener('click', { | }${end}`)).not.toContain('window');
		expect(getSuggestions(`addReversibleEventListener(window, 'click', { | }${end}`)).not.toContain('window');
	});
});
