// The hand-written types compile in a real TypeScript project: every entry point, the new options, the element,
// and the errors TypeScript should report, under each module resolution mode (and without skipLibCheck).
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { execFileSync } = require("child_process");
const fs = require("fs");
const os = require("os");
const path = require("path");

const root = path.join(__dirname, "..");
const tsc = require.resolve("typescript/lib/tsc.js");
// TypeScript 6 deprecates moduleResolution node10 (still checked here for older TypeScript users) and asks
// for this opt-in; TypeScript 5 rejects the value, so only set it from 6 on.
const tsMajor = Number(require("typescript/package.json").version.split(".")[0]);
const deprecations = tsMajor >= 6 ? { ignoreDeprecations: `${tsMajor}.0` } : {};

const MODES = {
	"bundler": [{ module: "esnext", moduleResolution: "bundler" }, undefined],
	"node16, CommonJS project": [{ module: "node16", moduleResolution: "node16" }, "commonjs"],
	"node16, ESM project": [{ module: "node16", moduleResolution: "node16" }, "module"],
	"nodenext, ESM project": [{ module: "nodenext", moduleResolution: "nodenext" }, "module"],
	"node10 (old resolution, through typesVersions)": [{ module: "commonjs", moduleResolution: "node10", target: "es2020" }, undefined],
	"isolatedModules + verbatimModuleSyntax": [{ module: "esnext", moduleResolution: "bundler", isolatedModules: true, verbatimModuleSyntax: true }, "module"]
};

for (const [name, [options, type]] of Object.entries(MODES)) {
	test(`types compile with ${name}`, () => {
		const dir = fs.mkdtempSync(path.join(os.tmpdir(), "circle-loader-types-"));
		try {
			fs.mkdirSync(path.join(dir, "node_modules"));
			fs.symlinkSync(root, path.join(dir, "node_modules", "circle-loader"), "dir"); // as if installed
			fs.writeFileSync(path.join(dir, "package.json"), JSON.stringify(type ? { type } : {}));
			fs.copyFileSync(path.join(__dirname, "types", "use.ts"), path.join(dir, "use.ts"));
			fs.writeFileSync(
				path.join(dir, "tsconfig.json"),
				JSON.stringify({ compilerOptions: Object.assign({ strict: true, noEmit: true, skipLibCheck: false, lib: ["es2022", "dom"], types: [] }, deprecations, options), files: ["use.ts"] })
			);
			try {
				execFileSync(process.execPath, [tsc, "-p", dir], { encoding: "utf8", stdio: "pipe" });
			} catch (error) {
				assert.fail(`tsc failed:\n${error.stdout || error.message}`);
			}
		} finally {
			fs.rmSync(dir, { recursive: true, force: true });
		}
	});
}
