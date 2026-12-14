# Security policy

## Supported versions

Only the latest release (2.x) gets security fixes.

## Reporting a vulnerability

Please report it privately through GitHub: [Report a vulnerability](https://github.com/Majid-Ali-Watto/Loaders/security/advisories/new). Don't open a public issue for it.

Include the version, what you did and what happened. You can expect a first reply within a few days.

## What this package does and doesn't do

- No dependencies, no install scripts, no network access, no `eval`, and no HTML strings: text goes in with `textContent`. A test (`test/security.test.js`) checks the built files for these on every build.
- Option values reach the page as CSS variables, used only in color properties, never in a property that accepts `url()`.
- Releases are published from GitHub Actions with [npm provenance](https://docs.npmjs.com/generating-provenance-statements): `npm audit signatures` verifies them.
