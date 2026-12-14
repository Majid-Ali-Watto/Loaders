// Builds dist/ and the types: clean, Rollup, then the .d.mts copies.
// One script instead of `npm run build` inside other scripts, so `test`, `demo` and `docs:svgs`
// work the same with npm, yarn, pnpm and bun (none of them has to call another package manager).
const { execFileSync } = require("child_process");
const path = require("path");

const root = path.join(__dirname, "..");
const run = (...args) => execFileSync(process.execPath, args, { cwd: root, stdio: "inherit" });

run(path.join(__dirname, "clean.js"));
run(require.resolve("rollup/dist/bin/rollup"), "-c", "rollup.config.mjs");
run(path.join(__dirname, "copy-types.js"));
