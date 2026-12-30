import { copyFile } from 'node:fs/promises';
import { defineConfig } from 'tsdown';
import pkg from './package.json' with { type: 'json' };

const banner = `/*!
 * ${pkg.title} v${pkg.version}
 * Author: ${pkg.author.name} (${pkg.author.url})
 * Generated: ${new Date().toISOString().slice(0, 10)}
 * License: ${pkg.license}
 * Homepage: ${pkg.homepage}
 */`;

const library = {
	entry: { [pkg.name]: './src/index.ts' },
	platform: 'neutral',
	// oldest syntax level consumers have to support, independent of the compiler's default
	target: 'es2019',
	sourcemap: true,
	// added after minification, which would reformat it
	outputOptions: { postBanner: banner },
} as const;

export default defineConfig([
	{
		...library,
		format: 'esm',
		// isolatedDeclarations keeps the public API's types explicit, so the declarations never depend on inference
		dts: { compilerOptions: { isolatedDeclarations: true } },
		outExtensions: () => ({ js: '.mjs', dts: '.d.mts' }),
		hooks: {
			// TypeScript takes the module format of a declaration file from its extension, so each build needs its own
			'build:done': () => copyFile(pkg.exports['.'].import.types, pkg.exports['.'].require.types),
		},
	},
	{
		// for CommonJS and for browsers loading it as-is, hence minified
		...library,
		format: 'umd',
		globalName: 'reversibleEffect',
		minify: true,
		dts: false,
		clean: false,
		outputOptions: {
			entryFileNames: '[name].js',
			// the semicolon keeps the bundle intact when concatenated after a script that doesn't end with one
			postBanner: `${banner}\n;`,
		},
	},
]);
