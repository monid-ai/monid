import { assert, assertEquals, assertRejects } from "@std/assert";
import { testSealedUnit } from "@shared/testing";
import { verdictEngine } from "./webhook.ts";

/**
 * The execute half of the local webhook loop: a run it starts can give up
 * on a vendor job that is still live, and the engine reports that only
 * through its logger.
 */

Deno.test("webhook execute: a failed run says where it left the vendor job", async () => {
    // call.received runs this endpoint: the call is ALREADY live, so when
    // neither the poll nor the hangup gets through it may still be billing
    const engine = verdictEngine({
        transport: {
            execute: () => Promise.reject(new Error("vendor unreachable")),
        },
        sleep: () => Promise.resolve(),
    });
    const loaded = await engine.load(
        await testSealedUnit("saperly#inbound-calls"),
    );
    const lines: unknown[][] = [];
    const real = console.error;
    console.error = (...args: unknown[]) => {
        lines.push(args);
    };
    try {
        await assertRejects(
            () => loaded.run({ body: { callId: "call-1" } }),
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
