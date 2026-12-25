import { assert, assertEquals } from "@std/assert";
import { testBundle } from "@shared/testing";

const PRICES: Record<string, number> = {
    "agentsvc#web-scrape": 0.0015,
    "agentsvc#web-search": 0.0055,
    "agentsvc#news-search": 0.005,
    "agentsvc#crypto-news": 0.0025,
    "agentsvc#email-verify": 0.005,
    "agentsvc#domain-check": 0.009,
    "agentsvc#sanctions-screen": 0.005,
};

Deno.test("agentsvc: seven POST endpoints on one base URL, one US-dollar pool, flat per-call prices", async () => {
    const bundle = await testBundle();
    const ids = Object.keys(bundle.endpoints).filter((id) =>
        id.startsWith("agentsvc#")
    ).sort();
    assertEquals(ids, Object.keys(PRICES).sort());

    const provider = bundle.providers.agentsvc;
    assertEquals(provider.meta.displayName, "agentsvc.io");
    // one pool, US dollars: every endpoint's compiled doc drains `default`
    for (const id of Object.keys(PRICES)) {
        assertEquals(Object.keys(bundle.endpoints[id].usage.credits), [
            "default",
        ]);
    }

    const authKeys = new Set<string>();
    for (const [id, price] of Object.entries(PRICES)) {
        const doc = bundle.endpoints[id];
        const slug = id.split("#")[1];
        assertEquals(doc.request.method, "POST");
        assertEquals(
            doc.request.url,
            `https://agentsvc.io/api/v1/proxy/${slug}`,
        );
        const model = doc.usage.model;
        assertEquals(model.kind, "PER_CALL");
        if (model.kind === "PER_CALL") {
            assertEquals(model.consumes, { credit: "default", amount: price });
        }
        assertEquals(doc.input.toRequest, undefined);
        authKeys.add(doc.auth.inject.$fn.key);
    }
    // bearer auth is one shared fnTable entry for every endpoint
    assertEquals(authKeys.size, 1);
});

Deno.test("agentsvc: every endpoint states its price and a next step in the agent-facing text", async () => {
    const bundle = await testBundle();
    for (const id of Object.keys(PRICES)) {
        const meta = bundle.endpoints[id].meta;
        assert(meta.summary.length > 0, `${id}: summary`);
        assert((meta.description ?? "").length > 100, `${id}: description`);
        assert(
            meta.notes?.some((n: string) => n.startsWith("$")),
            `${id}: price note`,
        );
    }
});
