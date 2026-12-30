import { defineConfig } from 'vitest/config';

export default defineConfig({
	test: {
		environment: 'jsdom',
		typecheck: { include: ['test/**/*.test-d.ts'] },
	},
});
