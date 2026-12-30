# Tasks

- [x] Reproduce the bypasses from #178 against the closed-term lint
- [x] Resolve names lexically, including parameter initializers and computed member names
- [x] Reject `constructor`, `prototype` and `__proto__` as member accesses and keys, and reject `import()`
- [x] Seal function constructors at instantiation, and fail closed with `LINK_INTEGRITY` when the host locked a live one
- [x] Add regressions and check that every catalog fn still compiles
- [x] Bump the engine to 0.6.1, because engine/link.ts is on the contract list
