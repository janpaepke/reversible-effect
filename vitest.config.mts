import { playwright } from '@vitest/browser-playwright';
import { defineConfig } from 'vitest/config';

// read files or run TypeScript, which browsers can't
const nodeTests = ['test/eventMaps.test.ts', 'test/eventNameSuggestions.test.ts'];

export default defineConfig({
	test: {
		projects: [
			{
				test: {
					name: 'browser',
					include: ['test/**/*.test.ts'],
					exclude: nodeTests,
					browser: {
						enabled: true,
						headless: true,
						provider: playwright(),
						instances: [{ browser: 'chromium' }],
						screenshotFailures: false,
					},
				},
			},
			{
				test: { name: 'node', include: nodeTests },
			},
			{
				test: {
					name: 'types',
					typecheck: { enabled: true, only: true, include: ['test/**/*.test-d.ts'] },
				},
			},
		],
	},
});
