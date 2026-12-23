import { markFn } from "./fn-coverage.ts";

/**
 * `deno test --preload` module: names each compiled connector fn, so V8
 * coverage records it.
 *
 * Tests run the ARTIFACT: engine/link.ts evaluates a fn's source with
 * `new Function`, and Deno drops coverage of unnamed scripts. The name is
 * added here, from the outside, so the released engine stays unchanged.
 */
globalThis.Function = new Proxy(globalThis.Function, {
    construct: (target, args, newTarget) =>
        Reflect.construct(
            target,
            args.length === 1 ? [markFn(String(args[0]))] : args,
            newTarget,
        ),
});
