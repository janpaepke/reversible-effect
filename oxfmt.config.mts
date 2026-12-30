import { defineConfig } from 'oxfmt';

export default defineConfig({
	useTabs: true,
	singleQuote: true,
	printWidth: 120,
	arrowParens: 'avoid',
	trailingComma: 'es5',
	sortPackageJson: false,
	ignorePatterns: ['.claude'],
});
