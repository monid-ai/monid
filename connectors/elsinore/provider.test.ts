import { assertEquals } from "@std/assert";
import { testBundle } from "@shared/testing";
import provider, { zElsinoreCredentials } from "./provider.ts";

const IDS = {
    "elsinore#stores": "https://api.elsinore.app/v1/stores",
    "elsinore#resolve": "https://api.elsinore.app/v1/resolve",
    "elsinore#events": "https://api.elsinore.app/v1/events",
    "elsinore#stores/{seller_id}/events":
        "https://api.elsinore.app/v1/stores/{seller_id}/events",
    "elsinore#stores/{seller_id}/products":
        "https://api.elsinore.app/v1/stores/{seller_id}/products",
};

Deno.test("elsinore: five ids on the provider baseUrl; FREE synthesizes ONE shared empty usage fn", async () => {
    const bundle = await testBundle();
    const docs = Object.entries(IDS).map(([id, url]) => {
        const doc = bundle.endpoints[id];
        assertEquals(doc.request.url, url, id);
        assertEquals(doc.usage.consolidate, undefined, id);
        return doc;
    });
    const synthesizedKey = docs[0].usage.evidence.$fn.key;
    for (const doc of docs) {
        assertEquals(doc.usage.evidence.$fn.key, synthesizedKey);
        assertEquals(doc.usage.estimate.$fn.key, synthesizedKey);
    }
    assertEquals(
        bundle.fnTable[synthesizedKey].provenance,
        "core#usage.synthesizedEmpty",
    );
    // the pass-through inject is one provider fn shared by all five docs
    const injectKeys = new Set(docs.map((doc) => doc.auth.inject.$fn.key));
    assertEquals(injectKeys.size, 1);
});

Deno.test("elsinore: keyless — the credential shape needs nothing and inject sends the request unchanged", () => {
    assertEquals(zElsinoreCredentials.safeParse({}).success, true);
    // utils and logger are part of the hook's type but unused by this fn
    const inject = provider.auth?.inject as unknown as (
        arg: {
            data: {
                request: Record<string, unknown>;
                params: Record<string, string>;
            };
        },
    ) => Record<string, unknown>;
    const request = {
        url: "https://api.elsinore.app/v1/events",
        headers: { Accept: "application/json" },
        query: { limit: ["3"] },
    };
    assertEquals(inject({ data: { request, params: {} } }), request);
});
