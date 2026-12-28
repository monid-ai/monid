import { assertEquals } from "@std/assert";
import type { EndpointDoc } from "@shared/core";
import { apifySuite } from "./apify.ts";

Deno.test("drift bounds parallel reads and reports actors in sorted order", async () => {
    const docs = ["e", "d", "c", "b", "a"].map((id) => ({
        id,
        request: { url: `https://api.apify.com/v2/acts/${id}/runs` },
    } as EndpointDoc));
    const original = globalThis.fetch;
    let active = 0;
    let peak = 0;
    globalThis.fetch = async (url) => {
        peak = Math.max(peak, ++active);
        if (String(url).includes("/acts/a")) await Promise.resolve();
        await Promise.resolve();
        active--;
        return new Response(null, { status: 503 });
    };
    try {
        const findings = await apifySuite.run({
            docs,
            fix: false,
            token: "mock",
            log: () => {},
        });
        assertEquals(peak, 8);
        assertEquals(findings.map((f) => f.docId), [
            "a",
            "a",
            "b",
            "b",
            "c",
            "c",
            "d",
            "d",
            "e",
            "e",
        ]);
    } finally {
        globalThis.fetch = original;
    }
});
