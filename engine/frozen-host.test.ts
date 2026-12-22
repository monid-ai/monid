import { assert, assertEquals, assertThrows } from "@std/assert";
import { EngineError, EngineErrorCode } from "./errors.ts";
import { instantiate } from "./link.ts";

// A hardened host may lock its intrinsics before it loads the engine. Deno
// isolates test modules, so these locks stay inside this file.
// Sealed: `constructor` can no longer be deleted, but its value can change.
Object.seal(Function.prototype);
// Frozen: `constructor` can no longer change at all.
Object.freeze(Object.getPrototypeOf(async () => {}));

Deno.test("instantiate fails closed in a host that froze a function prototype", () => {
    const entry = {
        api: "0.0.0",
        kind: "fn",
        src: `(d) => d + 1`,
        provenance: "t",
    } as const;
    const ref = { $fn: { key: "k" } };
    const error = assertThrows(
        () => instantiate(entry, ref, "t"),
        EngineError,
    );
    assertEquals(error.code, EngineErrorCode.LINK_INTEGRITY);
    assert(error.message.includes("AsyncFunction.prototype.constructor"));
    // the sealed prototype's constructor was still writable, so it was made inert
    assertEquals(
        typeof Object.getPrototypeOf(() => {}).constructor,
        "undefined",
    );
    // the frozen one is left as the host locked it, and no fn was returned
    assertEquals(
        typeof Object.getPrototypeOf(async () => {}).constructor,
        "function",
    );
});
