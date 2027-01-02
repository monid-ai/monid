import { assertEquals } from "@std/assert";
import type { Json } from "@shared/core";
import { testBundle } from "@shared/testing";

/**
 * Fizzl's PUBLISHED x402 price per endpoint (each service's openapi.json,
 * checked 2026-12-16), written as LITERALS on purpose: deriving them from
 * the docs would make this a tautology. A new endpoint must state its row.
 */
const RATE: Record<string, { url: string; amount: number }> = {
    "fizzl#doctor/preflight": {
        url: "https://x402-doctor.fizzl.eu/api/v1/preflight",
        amount: 0.001,
    },
    "fizzl#ichimoku/signal": {
        url: "https://ichimoku-signal.fizzl.eu/signal/{pair}",
        amount: 0.01,
    },
    "fizzl#presign/check": {
        url: "https://presign-guard.fizzl.eu/v1/check",
        amount: 0.01,
    },
    "fizzl#presign/token": {
        url: "https://presign-guard.fizzl.eu/v1/token",
        amount: 0.01,
    },
};

async function fizzlIds(): Promise<string[]> {
    const bundle = await testBundle();
    return Object.keys(bundle.endpoints)
        .filter((id) => id.startsWith("fizzl#"))
        .sort();
}

Deno.test("fizzl docs: the four ids are exactly the rate table", async () => {
    assertEquals(await fizzlIds(), Object.keys(RATE).sort());
});

Deno.test("fizzl docs: one header key, own host per service, flat USD per call", async () => {
    const bundle = await testBundle();
    for (const id of await fizzlIds()) {
        const doc = bundle.endpoints[id];
        assertEquals(doc.request.url, RATE[id].url, id);
        assertEquals(
            bundle.fnTable[doc.auth.inject.$fn.key].provenance,
            "presets#auth.header",
            id,
        );
        assertEquals(doc.auth.inject.$fn.args, ["X-API-Key"], id);
        assertEquals(doc.timeouts, { requestMs: 30_000, runMs: 30_000 }, id);
        assertEquals(doc.usage.consolidate, undefined, id);
        assertEquals(doc.input.toRequest, undefined, id);
        assertEquals(doc.lifecycle, undefined, id);
        assertEquals(doc.usage.model.kind, "PER_CALL", id);
        assertEquals(
            (doc.usage.model as { consumes: Json }).consumes,
            { credit: "default", amount: RATE[id].amount },
            id,
        );
    }
});
