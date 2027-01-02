import { assertEquals } from "@std/assert";
import { directTransport, Engine } from "@monid/connector-engine";
import { testBundle, testSealedUnit } from "@shared/testing";

/**
 * The noise provider suite: what is true across the fourteen docs (the
 * vendor paths, keyless auth, the FREE model, fn provenance, the copy
 * rules). Each endpoint's happy, error, gate and live tests sit in its own
 * endpoint.test.ts.
 */

const ORIGIN = "https://api.bringnoise.com";

/** Every noise endpoint id → its vendor path (literals: deriving them from
 *  the docs would make the test a tautology). A new endpoint must add its
 *  row here. */
const VENDOR_PATH: Record<string, string> = {
    "noise#v1/discover/shows/{id}/similar": "/v1/discover/shows/{id}/similar",
    "noise#v1/episodes/{id}": "/v1/episodes/{id}",
    "noise#v1/people": "/v1/people",
    "noise#v1/people/p/{slug}": "/v1/people/p/{slug}",
    "noise#v1/shows/lookup": "/v1/shows/lookup",
    "noise#v1/shows/{slug}": "/v1/shows/{slug}",
    "noise#v1/topics": "/v1/topics",
    "noise#v1/topics/{slug}": "/v1/topics/{slug}",
    "noise#v1/transcripts/episodes/{id}": "/v1/transcripts/episodes/{id}",
    "noise#v1/transcripts/search": "/v1/transcripts/search",
    "noise#v1/transcripts/speakers": "/v1/transcripts/speakers",
    "noise#v1/transcripts/summary": "/v1/transcripts/summary",
    "noise#v1/trends": "/v1/trends",
    "noise#v1/trends/{slug}": "/v1/trends/{slug}",
};

/** The two endpoints that answer in Noise's app state shape and strip it
 *  down to the show and its episodes (design D3). */
const WORLD_SHAPE = ["noise#v1/episodes/{id}", "noise#v1/shows/{slug}"];

const noiseIds = async (): Promise<string[]> =>
    Object.keys((await testBundle()).endpoints)
        .filter((id) => id.startsWith("noise#"))
        .sort();

Deno.test("noise: the table covers exactly the 14 compiled endpoints, each a GET on its vendor path", async () => {
    const bundle = await testBundle();
    assertEquals(await noiseIds(), Object.keys(VENDOR_PATH).sort());
    for (const [id, path] of Object.entries(VENDOR_PATH)) {
        const doc = bundle.endpoints[id];
        assertEquals(doc.request.method, "GET", id);
        assertEquals(doc.request.url, ORIGIN + path, id);
        assertEquals(doc.request.headers?.Accept, "application/json", id);
    }
});

Deno.test("noise: one inject fn, keyless credentials, FREE with the synthesized usage fns, no meter", async () => {
    const bundle = await testBundle();
    const first = bundle.endpoints["noise#v1/transcripts/search"];
    const synthesized = first.usage.evidence.$fn.key;
    for (const id of Object.keys(VENDOR_PATH)) {
        const doc = bundle.endpoints[id];
        assertEquals(doc.auth.inject.$fn.key, first.auth.inject.$fn.key, id);
        // design D1: nothing required, so no MISSING_CREDENTIAL
        assertEquals(doc.auth.credentials.required ?? [], [], id);
        assertEquals(doc.usage.model, { kind: "FREE" }, id);
        assertEquals(doc.usage.consolidate, undefined, id);
        assertEquals(doc.usage.evidence.$fn.key, synthesized, id);
        assertEquals(doc.usage.estimate.$fn.key, synthesized, id);
        assertEquals(doc.output.fromError, undefined, id);
    }
});

Deno.test("noise: the two app-shape endpoints share one fromResponse; the rest pass the envelope through", async () => {
    const bundle = await testBundle();
    const key = bundle.endpoints[WORLD_SHAPE[0]].output.fromResponse?.$fn.key;
    assertEquals(typeof key, "string");
    for (const id of Object.keys(VENDOR_PATH)) {
        assertEquals(
            bundle.endpoints[id].output.fromResponse?.$fn.key,
            WORLD_SHAPE.includes(id) ? key : undefined,
            id,
        );
    }
});

Deno.test("noise: category podcasts and docs on bringnoise.com (both inherited from the provider), no price in the copy", async () => {
    const bundle = await testBundle();
    for (const id of Object.keys(VENDOR_PATH)) {
        const meta = bundle.endpoints[id].meta;
        assertEquals(meta.categories, ["podcasts"], id);
        assertEquals(meta.docsUrl, "https://bringnoise.com/docs", id);
        const copy = JSON.stringify(meta);
        assertEquals(
            /\$\d|\bfree\b|\bcosts?\b|\bcharged?\b/i.test(copy),
            false,
            id,
        );
    }
});

Deno.test("noise: a run with no credential sends none, and a stray key never egresses", async () => {
    const cases: Record<string, string>[] = [{}, { apiKey: "stray-key" }];
    for (const params of cases) {
        const sent: Record<string, string>[] = [];
        const engine = new Engine({
            transport: directTransport({
                params: () => Promise.resolve(params),
                fetch: (_input, init) => {
                    sent.push(
                        (init as { headers: Record<string, string> }).headers,
                    );
                    return Promise.resolve(
                        new Response(
                            JSON.stringify({
                                success: true,
                                data: [],
                                message: null,
                                error: null,
                            }),
                            {
                                status: 200,
                                headers: { "content-type": "application/json" },
                            },
                        ),
                    );
                },
            }),
        });
        const loaded = await engine.load(
            await testSealedUnit("noise#v1/discover/shows/{id}/similar"),
        );
        const result = await loaded.run({ pathParams: { id: "acquired" } });
        const label = JSON.stringify(params);
        assertEquals(result.httpStatus, 200, label);
        assertEquals(result.usage, { credits: {}, evidence: {} }, label);
        assertEquals(sent, [{ Accept: "application/json" }], label);
    }
});
