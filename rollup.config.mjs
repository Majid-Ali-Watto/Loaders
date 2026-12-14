import resolve from "@rollup/plugin-node-resolve"; // Allows Rollup to find and bundle external modules from `node_modules`
import commonjs from "@rollup/plugin-commonjs"; // Converts CommonJS modules to ES6 so they can be included in the Rollup bundle
import { transform as minifyCss } from "lightningcss"; // Minifies the CSS
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const variantsFile = fileURLToPath(new URL("src/variants.js", import.meta.url));
// Every variant export except allVariants, for the per-variant CDN scripts.
const variantNames = Array.from(readFileSync(variantsFile, "utf8").matchAll(/^export const (\w+) = \{/gm), (m) => m[1]);

// `import css from "./x.css"` gives the minified CSS as a string. The code adds it to the page only when needed.
// It is cut after every "}" (one string per rule, joined with +) so no line of the published file is long.
// Bundlers fold the + back into a single string when they minify.
const cssString = () => ({
	name: "css-string",
	transform(code, id) {
		if (!id.endsWith(".css")) return null;
		const { code: minified } = minifyCss({ filename: id, code: Buffer.from(code), minify: true });
		const rules = minified.toString().split(/(?<=\})/).map((rule) => JSON.stringify(rule));
		return { code: `export default ${rules.join("\n\t+ ")};`, map: { mappings: "" } };
	}
});

// The JavaScript is not minified: Socket and other scanners flag minified packages, and readable code is easier to audit.
const plugins = () => [
	resolve(),
	commonjs(),
	cssString()
];

export default [
	// The entry points, as CommonJS (.js) and ES modules (.mjs). Code they share goes into dist/chunks/.
	//   core     = "circle-loader" and "circle-loader/core"  the Loader and the default "circle" variant
	//   all      = "circle-loader/all"      everything, every variant registered
	//   variants = "circle-loader/variants" each variant as a separate, tree-shakable export
	//   element  = "circle-loader/element"  the <circle-loader> custom element (with every variant)
	{
		input: { core: "src/core.js", all: "src/all.js", variants: "src/variants.js", element: "src/element.js" },
		output: [
			{ dir: "dist", format: "cjs", entryFileNames: "[name].js", chunkFileNames: "chunks/[name]-[hash].js", exports: "named", sourcemap: true },
			// .mjs so Node always reads it as ESM (Next/Nuxt servers)
			{ dir: "dist", format: "esm", entryFileNames: "[name].mjs", chunkFileNames: "chunks/[name]-[hash].mjs", sourcemap: true }
		],
		plugins: plugins()
	},
	// The <script> tag (IIFE) build for CDNs: everything, exposed as window.CircleLoader.Loader
	{
		input: "src/all.js",
		output: { file: "dist/circle-loader.min.js", format: "iife", name: "CircleLoader", sourcemap: true },
		plugins: plugins()
	},
	// The same, plus the <circle-loader> element.
	{
		input: "src/element.js",
		output: { file: "dist/circle-loader.element.min.js", format: "iife", name: "CircleLoader", sourcemap: true },
		plugins: plugins()
	},
	// Core only (the "circle" variant), for pages that add a few variants with the scripts below.
	{
		input: "src/core.js",
		output: { file: "dist/circle-loader.core.min.js", format: "iife", name: "CircleLoader", sourcemap: true },
		plugins: plugins()
	},
	// One script per variant (dist/variants/<name>.min.js). Each registers its variant with the
	// CircleLoader global, so load it after circle-loader.core.min.js.
	...variantNames.filter((name) => name !== "circle").map((name) => ({
		input: "\0variant:" + name,
		output: { file: `dist/variants/${name}.min.js`, format: "iife" },
		treeshake: { moduleSideEffects: false }, // keeps the core (imported for `circle`) out
		plugins: [
			{
				name: "variant-entry",
				resolveId: (id) => (id.startsWith("\0variant:") ? id : null),
				load: (id) =>
					id.startsWith("\0variant:")
						? `import { ${name} as variant } from ${JSON.stringify(variantsFile)};
var global = typeof window !== "undefined" ? window : undefined;
var Loader = global && global.CircleLoader && global.CircleLoader.Loader;
if (Loader) Loader.register(variant);
else if (global) console.warn("[circle-loader] Load circle-loader.core.min.js before variants/${name}.min.js.");`
						: null
			},
			...plugins()
		]
	}))
];
