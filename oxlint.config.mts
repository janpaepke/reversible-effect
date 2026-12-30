import { defineConfig } from 'oxlint';

export default defineConfig({
	plugins: ['typescript', 'unicorn', 'oxc', 'vitest'],
	options: { typeAware: true, typeCheck: true, reportUnusedDisableDirectives: 'error' },
	// warnings would not fail CI
	categories: { correctness: 'error' },
	// the environments import the built package, which linting must not depend on; `test:env` type-checks them instead
	ignorePatterns: ['dist/**', 'test/environments/**'],
	rules: {
		// the recommended rules of ESLint and typescript-eslint that aren't part of `correctness`
		'no-array-constructor': 'error',
		'no-case-declarations': 'error',
		'no-empty': 'error',
		'no-fallthrough': 'error',
		'no-prototype-builtins': 'error',
		'no-regex-spaces': 'error',
		'no-unexpected-multiline': 'error',
		'no-useless-assignment': 'error',
		'no-var': 'error',
		'prefer-const': 'error',
		'prefer-rest-params': 'error',
		'prefer-spread': 'error',
		'preserve-caught-error': 'error',
		'typescript/ban-ts-comment': 'error',
		'typescript/no-empty-object-type': 'error',
		'typescript/no-explicit-any': 'error',
		'typescript/no-namespace': 'error',
		'typescript/no-require-imports': 'error',
		'typescript/no-unnecessary-type-constraint': 'error',
		'typescript/no-unsafe-function-type': 'error',
		// `() => void null` is the tests' no-op
		'typescript/no-meaningless-void-operator': 'off',
		// noise for mocks that are only checked for being called
		'vitest/require-mock-type-parameters': 'off',
		// "does not throw" and type tests assert without calling `expect`
		'vitest/expect-expect': 'off',
	},
	overrides: [
		{
			// the library itself: typescript-eslint's recommended rules that need type information
			files: ['src/**/*.ts'],
			rules: {
				'typescript/no-implied-eval': 'error',
				'typescript/no-misused-promises': 'error',
				'typescript/no-unnecessary-type-assertion': 'error',
				'typescript/no-unsafe-argument': 'error',
				'typescript/no-unsafe-assignment': 'error',
				'typescript/no-unsafe-call': 'error',
				'typescript/no-unsafe-enum-comparison': 'error',
				'typescript/no-unsafe-member-access': 'error',
				'typescript/no-unsafe-return': 'error',
				'typescript/only-throw-error': 'error',
				'typescript/prefer-promise-reject-errors': 'error',
				'typescript/require-await': 'error',
				'typescript/restrict-plus-operands': 'error',
				'typescript/restrict-template-expressions': 'error',
			},
		},
		{
			// plain JavaScript: unlike in TypeScript files, no type check catches undefined names here
			files: ['**/*.{cjs,mjs}'],
			env: { node: true },
			rules: { 'no-undef': 'error' },
		},
		{
			files: ['**/*.cjs'],
			rules: { 'typescript/no-require-imports': 'off' },
		},
	],
});
