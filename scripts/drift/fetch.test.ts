import { assertEquals } from "@std/assert";
import type { EndpointDoc } from "@shared/core";
import { apifySuite } from "./apify.ts";

Deno.test("drift reports failed reads and keeps checking the other URLs", async () => {
    const docs = ["a", "b"].map((id) => ({
        id,
        request: { url: `https://api.apify.com/v2/acts/${id}/runs` },
    } as EndpointDoc));
    const original = globalThis.fetch;
    globalThis.fetch = async (url) => {
        const path = String(url);
        if (path.endsWith("/a")) throw new TypeError("offline");
        if (path.endsWith("/b")) return Response.json(null);
        if (path.includes("/a/")) return new Response("{");
        return new Response(null, { status: 503 });
    };
    try {
        const findings = await apifySuite.run({
            docs,
            fix: false,
            token: "mock",
            log: () => {},
        });
        assertEquals(findings.map((f) => [f.docId, f.check, f.message]), [
            ["a", "fetch", "actor fetch → request failed"],
            ["a", "fetch", "builds/default → invalid JSON"],
            ["b", "fetch", "actor fetch → invalid response"],
            ["b", "fetch", "builds/default → 503"],
        ]);
    } finally {
        globalThis.fetch = original;
    }
});
