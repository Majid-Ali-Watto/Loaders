// The published JavaScript must not contain code that reaches the network, runs strings as code, or writes
// HTML strings, and must not contain URL strings (Socket reports them as supply-chain risk).
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const dist = path.join(__dirname, "..", "dist");
const files = [];
(function walk(dir) {
	for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
		const file = path.join(dir, entry.name);
		if (entry.isDirectory()) walk(file);
		else if (/\.m?js$/.test(entry.name)) files.push(file);
	}
})(dist);

const FORBIDDEN = {
	"a URL string": /\b(?:https?|wss?|ftp):\/\//,
	"HTML string writes": /\b(?:innerHTML|outerHTML|insertAdjacentHTML|document\.write)\b/,
	"code from strings": /\beval\s*\(|\bnew\s+Function\b/,
	"network access": /\b(?:fetch|XMLHttpRequest|WebSocket|sendBeacon|importScripts)\b/
};

test("there are built files to check", () => {
	assert.ok(files.length > 50, `found ${files.length} files`);
});

for (const [what, pattern] of Object.entries(FORBIDDEN)) {
	test(`no built file contains ${what}`, () => {
		const found = files.filter((file) => pattern.test(fs.readFileSync(file, "utf8")));
		assert.deepEqual(found.map((file) => path.relative(dist, file)), []);
	});
}
