import { assertEquals } from "@std/assert";
import { instantiate } from "./link.ts";

// A hardened host may freeze its intrinsics before it loads the engine. Deno
// isolates test modules, so this freeze stays inside this file.
Object.freeze(Function.prototype);

Deno.test("instantiate works in a host that froze Function.prototype", () => {
    const entry = {
        api: "0.0.0",
        kind: "fn",
        src: `(d) => d + 1`,
        provenance: "t",
    } as const;
    const ref = { $fn: { key: "k" } };
    assertEquals((instantiate(entry, ref, "t") as (d: number) => number)(1), 2);
    // the host's lock is left as it was; what the host left open is sealed
    assertEquals(Object.getPrototypeOf(() => {}).constructor, Function);
    assertEquals(
        typeof Object.getPrototypeOf(async () => {}).constructor,
        "undefined",
    );
});
