import { playwright } from '@vitest/browser-playwright';
import { defineConfig } from 'vitest/config';

export default defineConfig({
	test: {
		projects: [
			{
				test: {
					name: 'browser',
					include: ['test/browser/**/*.test.ts'],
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
				// tests that read files or run TypeScript, which browsers can't
				test: { name: 'node', include: ['test/node/**/*.test.ts'] },
			},
			{
				test: {
					name: 'types',
					typecheck: { enabled: true, only: true, include: ['test/types/**/*.test-d.ts'] },
				},
			},
		],
	},
});
