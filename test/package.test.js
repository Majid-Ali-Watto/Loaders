// What every package manager (npm, yarn, pnpm, bun) and runtime relies on: the published files, the exports map,
// no dependencies, and scripts that don't call another package manager. Runs against dist/, as a consumer would.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
const pkg = require("../package.json");
const exists = (file) => fs.existsSync(path.join(root, file));

// Every file path inside the exports map.
function targets(value, out = []) {
	if (typeof value === "string") out.push(value);
	else if (value && typeof value === "object") Object.values(value).forEach((v) => targets(v, out));
	return out;
}

test("every file in the exports map exists after a build (wildcards aside)", () => {
	for (const file of targets(pkg.exports)) {
		if (file.includes("*")) continue;
		assert.ok(exists(file), file);
	}
	for (const field of ["main", "module", "types", "unpkg", "jsdelivr"]) assert.ok(exists(pkg[field]), `${field}: ${pkg[field]}`);
	for (const list of Object.values(pkg.typesVersions["*"])) list.forEach((file) => assert.ok(exists(file), file));
});

test("every published entry loads through the package name, as CommonJS and as ESM", async () => {
	const entries = Object.keys(pkg.exports).filter((key) => /^(\.|\.\/all|\.\/core|\.\/variants|\.\/element)$/.test(key));
	assert.equal(entries.length, 5);
	for (const key of entries) {
		const name = pkg.name + key.slice(1);
		const cjs = require(name);
		const esm = await import(name);
		assert.deepEqual(Object.keys(cjs).sort(), Object.keys(esm).filter((k) => k !== "default").sort(), name);
		if (key !== "./variants") assert.equal(typeof esm.Loader.start, "function", name);
	}
});

test("the package has no dependencies, so any package manager installs it alone", () => {
	for (const field of ["dependencies", "peerDependencies", "optionalDependencies", "bundledDependencies", "bundleDependencies"]) {
		assert.equal(pkg[field], undefined, field);
	}
	assert.equal(pkg.scripts.postinstall, undefined);
	assert.equal(pkg.scripts.preinstall, undefined);
	assert.equal(pkg.scripts.install, undefined);
});

test("scripts don't call another package manager, so they run with npm, yarn, pnpm and bun", () => {
	for (const [name, command] of Object.entries(pkg.scripts)) {
		assert.doesNotMatch(command, /\b(npm|npx|yarn|pnpm|bun|bunx)\b/, `${name}: ${command}`);
	}
});

test("the published files list covers what the exports map points at", () => {
	for (const dir of ["dist", "types"]) assert.ok(pkg.files.includes(dir), dir);
	assert.ok(pkg.files.includes("README.md"));
});
