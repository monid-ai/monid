# Harden closed-term fns

The closed-term lint is the only guard that keeps connector fns away from host globals such as `fetch` and `Deno`, and the engine instantiates fns with `new Function` in the host realm (issue #178). The lint could be bypassed: `.constructor` reached `Function` from a whitelisted global, `import()` loaded a module, and a declaration anywhere in a fn hid a global everywhere in it. Close those routes at compile time, and make every function kind's `constructor` inert at instantiation, for keys the lint cannot see.
