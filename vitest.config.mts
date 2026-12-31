import { playwright } from '@vitest/browser-playwright';
import { defineConfig } from 'vitest/config';

export default defineConfig({
	test: {
		projects: [
			{
				test: {
					name: 'browser',
					include: ['test/**/*.test.ts'],
					exclude: ['test/eventMaps.test.ts'],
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
				// reads files, which browsers can't
				test: { name: 'node', include: ['test/eventMaps.test.ts'] },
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
