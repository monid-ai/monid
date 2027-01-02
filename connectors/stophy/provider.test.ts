import { assertEquals } from "@std/assert";
import { fromFileUrl } from "@std/path";
import { directTransport, Engine } from "@monid/connector-engine";
import { loadFixture, testBundle, testSealedUnit } from "@shared/testing";

const chains = fromFileUrl(new URL("./fixtures/", import.meta.url));

const TOOLS = [
    ["youtube/search", "youtube", "search", { query: "a" }],
    ["youtube/transcript", "youtube", "transcript", { video: "a" }],
    ["reddit/search", "reddit", "search", { query: "a" }],
    ["reddit/post", "reddit", "post", { post: "a" }],
    ["google-maps/search", "google_maps", "search", { query: "a" }],
    ["google-maps/reviews", "google_maps", "reviews", { place: "a" }],
    ["amazon/search", "amazon", "search", { query: "a" }],
    ["amazon/product", "amazon", "product", { product: "a" }],
    ["tiktok/transcript", "tiktok", "transcript", { video: "a" }],
] as const;

for (const [id, provider, capability, options] of TOOLS) {
    Deno.test(`stophy#${id} on the wire: the tool's name is added`, async () => {
        // replay matches method and URL only, so capture the issued body
        const fixture = await loadFixture(
            `${chains}${id.replace("/", "-")}-ok.json`,
        );
        const sent: unknown[] = [];
        const engine = new Engine({
            transport: directTransport({
                params: () => Promise.resolve({ apiKey: "test-key" }),
                fetch: (input, init) => {
                    sent.push([
                        String(input),
                        new Headers(init?.headers).get("authorization"),
                        JSON.parse(String(init?.body)),
                    ]);
                    return Promise.resolve(
                        Response.json(fixture.calls[0].res.body),
                    );
                },
            }),
            resources: { owned: () => Promise.resolve([]) },
        });
        const loaded = await engine.load(await testSealedUnit(`stophy#${id}`));
        await loaded.run({ body: options });
        assertEquals(sent, [[
            "https://api.stophy.dev/v1/scrape",
            "Bearer test-key",
            { tool: { provider, capability, options } },
        ]]);
    });
}

Deno.test("stophy: all 11 endpoints share the provider's auth, receipt and error fns", async () => {
    const bundle = await testBundle();
    const docs = Object.entries(bundle.endpoints)
        .filter(([id]) => id.startsWith("stophy#"));
    assertEquals(docs.length, 11);
    const [, first] = docs[0];
    for (const [id, doc] of docs) {
        assertEquals(doc.auth.inject.$fn.key, first.auth.inject.$fn.key, id);
        assertEquals(
            doc.usage.consolidate?.$fn.key,
            first.usage.consolidate?.$fn.key,
            id,
        );
        assertEquals(
            doc.output.fromError?.$fn.key,
            first.output.fromError?.$fn.key,
            id,
        );
    }
});
