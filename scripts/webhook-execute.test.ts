import { assert, assertEquals, assertRejects } from "@std/assert";
import { testBundle } from "@shared/testing";
import { executeVerdict } from "./webhook.ts";

/**
 * The execute half of the local webhook loop: a run it starts can give up
 * on a vendor job that is still live, and the engine reports that only
 * through its logger.
 */

/** The run owns nothing and fails before it has effects to persist. */
const emptyStore = {
    owned: () => Promise.resolve([]),
    list: () => Promise.resolve([]),
    get: () => Promise.resolve(undefined),
    provision: () => Promise.reject(new Error("unexpected provision")),
    refresh: () => Promise.reject(new Error("unexpected refresh")),
    release: () => Promise.reject(new Error("unexpected release")),
    close() {},
};

Deno.test("webhook execute: a failed run says where it left the vendor job", async () => {
    const bundle = await testBundle();
    const lines: unknown[][] = [];
    const real = console.error;
    console.error = (...args: unknown[]) => {
        lines.push(args);
    };
    try {
        // call.received runs this endpoint: the call is ALREADY live, so when
        // neither the poll nor the hangup gets through it may still be billing
        await assertRejects(
            () =>
                executeVerdict(
                    bundle,
                    {
                        who: { kind: "alias", e164: "+15550000002" },
                        what: {
                            action: "run",
                            endpoint: "saperly#inbound-calls",
                            input: { body: { callId: "call-1" } },
                        },
                    },
                    () => Promise.resolve(emptyStore),
                    {
                        transport: {
                            execute: () =>
                                Promise.reject(new Error("vendor unreachable")),
                        },
                        sleep: () => Promise.resolve(),
                    },
                ),
            Error,
            "vendor unreachable",
        );
    } finally {
        console.error = real;
    }
    const left = lines.find(([line]) =>
        String(line).startsWith("[webhook] error: ") &&
        String(line).includes("UNRESOLVED")
    );
    assert(left !== undefined, "the UNRESOLVED vendor job was not reported");
    const fields = left[1] as Record<string, unknown>;
    assertEquals(fields.id, "saperly#inbound-calls");
    assertEquals(fields.externalRunId, "call-1");
});
