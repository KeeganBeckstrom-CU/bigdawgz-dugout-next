# Basepaths test copy

A safe place to try the simplified design. Copied from the live app on Dec 17, 2026.

- Runs on sample players. The team database is off, and `assets/test-mode.js` also blocks any call to it.
- Everything saved here is kept apart from the real app on the same phone (keys start with `test:`).
- When a change is approved, bring the changed files to the live repo, but never `assets/test-mode.js`, the script tag that loads it, or the `DZ_NET=null` line.
