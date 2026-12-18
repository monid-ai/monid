# Design

## Lint

Names resolve lexically. `let`, `const`, `class` and function declarations bind in their block, `var` in its function's body, parameters in their function, a catch variable in its clause, and a named function or class expression in itself. Two places are evaluated outside the scope they sit in: parameter initializers do not see a body `var`, and a computed member name does not see the member's own parameters.

`constructor`, `prototype` and `__proto__` are compile errors as a member access (`x.constructor`), as a static string key (`x["constructor"]`, ``x[`constructor`]``), and as a key in object destructuring or an object literal, static computed keys included. Object literals are covered because an assignment pattern such as `({ constructor: F } = Object)` parses as one. Array elements and rest elements are not keys, so a local may still have one of these names. `import()` and `import.meta` are compile errors.

## Runtime seal

The lint cannot see keys built at run time (`[][k]` with `k` computed), and computed access cannot be banned: 28 of the 568 catalog fns use it. Before it instantiates a fn, the engine therefore defines `constructor` as undefined, non-writable and non-configurable on the prototypes of ordinary, async, generator and async generator functions.

The seal is process-wide and permanent: host code in the same realm also sees an undefined `.constructor` on its own functions. Loading fails closed: if the host locked a `constructor` that is still a function, for example by freezing `Function.prototype`, instantiation throws `LINK_INTEGRITY` rather than run a fn that could reach it. Such a host has to make the constructors inert before it locks them, or run fns in a separate realm. A `constructor` that is locked in place but still writable, as on a sealed prototype, is made inert as usual.

## Not covered

Fns still run in the host realm. Whitelisted built-ins stay mutable, so a fn can change them for the whole process. Real isolation, such as a separate realm for fns, belongs with a host that runs fns with live credentials.
