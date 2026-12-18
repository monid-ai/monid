import { assertEquals } from "@std/assert";
import { testBundle } from "@shared/testing";

/** Tolca's published list prices, dollars per call. */
const PRICES: Record<string, number> = {
    "tolca#v1/company-enrich": 0.02,
    "tolca#v1/payment-check": 0.01,
    "tolca#v1/sanctions-check": 0.005,
    "tolca#v1/verify-business": 0.05,
};

// Endpoint behaviour (happy, provider error, schema gate, live) lives in
// each endpoints/<service>/endpoint.test.ts; this file pins the provider.
Deno.test("tolca: four flat PER_CALL docs on the partner route, one auth fn", async () => {
    const bundle = await testBundle();
    const ids = Object.keys(bundle.endpoints).filter((id) =>
        id.startsWith("tolca#")
    ).sort();
    assertEquals(ids, Object.keys(PRICES).sort());
    const first = bundle.endpoints[ids[0]];
    for (const id of ids) {
        const doc = bundle.endpoints[id];
        assertEquals(doc.usage.model.kind, "PER_CALL", id);
        // the public x402 path is the id; the partner twin is the wire path
        assertEquals(
            doc.request.url,
            "https://tolca.tonbot.ca/partner/" + id.slice("tolca#".length),
            id,
        );
        assertEquals(doc.request.method, "POST", id);
        // one header-injection fn for the whole provider
        assertEquals(doc.auth.inject.$fn.key, first.auth.inject.$fn.key, id);
        // flat models: the compiler-synthesized empty quantities, shared
        assertEquals(
            doc.usage.evidence.$fn.key,
            first.usage.evidence.$fn.key,
            id,
        );
    }
});
