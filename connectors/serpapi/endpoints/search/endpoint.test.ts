import { assert, assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json } from "@shared/core";
import {
    estimateEndpoint,
    liveSkip,
    loadFixture,
    recordingFetch,
    runEndpoint,
    scrubCalls,
    testBundle,
    testSealedUnit,
} from "@shared/testing";
import type { RecordedCall } from "@shared/testing";
import { directTransport, Engine } from "@monid/connector-engine";

const ID = "serpapi#search";
const chains = fromFileUrl(new URL("../../fixtures/", import.meta.url));

Deno.test(`${ID} provenance: one generic GET /search endpoint, flat PER_CALL, no consolidate`, async () => {
    const bundle = await testBundle();
    const ids = Object.keys(bundle.endpoints).filter((id) =>
        id.startsWith("serpapi#")
    );
    assertEquals(ids, [ID]);

    const doc = bundle.endpoints[ID];
    assertEquals(doc.request.method, "GET");
    assertEquals(doc.request.url, "https://serpapi.com/search");
    assertEquals(doc.usage.consolidate, undefined);
    assertEquals(Object.keys(doc.usage.credits), ["default"]);
    assertEquals(doc.usage.model.kind, "PER_CALL");
});

Deno.test(`${ID} wire: forwards engine + arbitrary params, injects source and api_key, strips caller api_key`, async () => {
    const unit = await testSealedUnit(ID);
    const seen: { url: string; method: string; auth: string | null }[] = [];
    const fetch: typeof globalThis.fetch = (input, init) => {
        const req = input instanceof Request ? input : new Request(input, init);
        seen.push({
            url: req.url,
            method: req.method,
            auth: req.headers.get("authorization"),
        });
        return Promise.resolve(
            new Response(JSON.stringify({ organic_results: [] }), {
                status: 200,
                headers: { "content-type": "application/json" },
            }),
        );
    };
    const loaded = await new Engine({
        transport: directTransport({
            fetch,
            params: () => Promise.resolve({ apiKey: "real-key" }),
        }),
    }).load(unit);

    await loaded.run({
        queryParams: {
            engine: "google_maps",
            q: "coffee",
            ll: "@40.7455096,-74.0083012,14z",
            num: 5,
            api_key: "caller-supplied-key",
            API_KEY: "uppercase-key",
            Api_Key: "mixed-key",
            "": "blank-key",
        },
    });

    assertEquals(seen.length, 1);
    assertEquals(seen[0].method, "GET");
    assertEquals(seen[0].auth, null);
    const u = new URL(seen[0].url);
    assertEquals(u.origin + u.pathname, "https://serpapi.com/search");
    assertEquals(u.searchParams.get("engine"), "google_maps");
    assertEquals(u.searchParams.get("q"), "coffee");
    assertEquals(u.searchParams.get("ll"), "@40.7455096,-74.0083012,14z");
    assertEquals(u.searchParams.get("num"), "5");
    assertEquals(u.searchParams.get("source"), "monid");
    assertEquals(u.searchParams.getAll("api_key"), ["real-key"]);
    assert(!seen[0].url.includes("caller-supplied-key"));
    assert(!seen[0].url.includes("uppercase-key"));
    assert(!seen[0].url.includes("mixed-key"));
    assert(!u.searchParams.has(""));
});

Deno.test(`${ID} happy (google JSON): bills 1 search and returns vendor payload`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${chains}synthetic-google-ok.json`);
    const result = await runEndpoint({
        unit,
        input: { queryParams: { engine: "google", q: "Coffee", num: 2 } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 1 },
        evidence: { CALL: 1 },
    });
    const out = result.output as Record<string, Json>;
    assert(Array.isArray(out.organic_results));
    assertEquals(out.organic_results.length, 2);
});

Deno.test(`${ID} happy (search_index Markdown): returns Markdown string and bills 1 search`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(
        `${chains}synthetic-search-index-md.json`,
    );
    const result = await runEndpoint({
        unit,
        input: {
            queryParams: {
                engine: "search_index",
                q: "Coffee",
                num: 2,
                output: "md",
            },
        },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 1 },
        evidence: { CALL: 1 },
    });
    assertEquals(typeof result.output, "string");
    assert((result.output as string).length > 0);
});

Deno.test(`${ID} empty results (200): still bills 1 search`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${chains}synthetic-search-empty.json`);
    const result = await runEndpoint({
        unit,
        input: {
            queryParams: {
                engine: "google_light",
                q: "Coffee",
                start: 900,
            },
        },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 1 },
        evidence: { CALL: 1 },
    });
});

Deno.test(`${ID} provider error (400 / 401): completes as data with zero usage`, async () => {
    const unit = await testSealedUnit(ID);
    const badReq = await loadFixture(`${chains}synthetic-bad-request.json`);
    const r400 = await runEndpoint({
        unit,
        input: {
            queryParams: { engine: "search_index", q: "Coffee", num: 0 },
        },
        mode: "replay",
        fixture: badReq,
    });
    assertEquals(r400.httpStatus, 400);
    assertEquals(r400.isProviderError, true);
    assertEquals(r400.usage, { credits: {}, evidence: {} });

    const unauth = await loadFixture(`${chains}synthetic-unauthorized.json`);
    const r401 = await runEndpoint({
        unit,
        input: { queryParams: { engine: "google", q: "test" } },
        mode: "replay",
        fixture: unauth,
    });
    assertEquals(r401.httpStatus, 401);
    assertEquals(r401.isProviderError, true);
    assertEquals(r401.usage, { credits: {}, evidence: {} });
});

Deno.test(`${ID} estimate: flat 1 search for any engine`, async () => {
    const unit = await testSealedUnit(ID);
    const est = await estimateEndpoint(unit, {
        queryParams: { engine: "youtube", search_query: "deno" },
    });
    assertEquals(est, { credits: { default: 1 }, evidence: { CALL: 1 } });
});

Deno.test(`${ID} schema gate: requires engine, rejects bad output / nested objects / body`, async () => {
    const unit = await testSealedUnit(ID);
    for (
        const bad of [
            {},
            { queryParams: {} },
            { queryParams: { engine: "" } },
            { queryParams: { engine: "   " } },
            { queryParams: { engine: "google&api_key=bad" } },
            { queryParams: { engine: "google", output: "html" } },
            { queryParams: { engine: "google", no_cache: "true" } },
            { queryParams: { engine: "google", nested: { a: 1 } } },
            { queryParams: { engine: "google" }, body: { q: "nope" } },
        ]
    ) {
        await assertRejects(
            () => estimateEndpoint(unit, bad as Record<string, unknown>),
            Error,
            undefined,
            `should reject ${JSON.stringify(bad)}`,
        );
    }
});

Deno.test(`${ID} record: masks live api_key to test-key and replays cleanly`, async () => {
    const sentinel = "SENTINEL_LIVE_KEY_98765";
    const unit = await testSealedUnit(ID);
    const liveUrls: string[] = [];
    const sink: RecordedCall[] = [];
    const fakeUpstream: typeof globalThis.fetch = (input) => {
        liveUrls.push(String(input));
        return Promise.resolve(
            new Response(
                JSON.stringify({ organic_results: [{ position: 1 }] }),
                {
                    status: 200,
                    headers: { "content-type": "application/json" },
                },
            ),
        );
    };
    const loaded = await new Engine({
        transport: directTransport({
            fetch: recordingFetch(fakeUpstream, sink),
            params: () => Promise.resolve({ apiKey: sentinel }),
        }),
    }).load(unit);

    await loaded.run({
        queryParams: { engine: "google", q: "Coffee", num: 1 },
    });

    assertEquals(liveUrls.length, 1);
    assert(liveUrls[0].includes(`api_key=${sentinel}`));
    assertEquals(sink.length, 1);
    assert(!sink[0].req.url.includes(sentinel));
    assert(sink[0].req.url.includes("api_key=test-key"));

    const scrubbed = scrubCalls(sink);
    assert(!JSON.stringify(scrubbed).includes(sentinel));

    const replayed = await runEndpoint({
        unit,
        input: { queryParams: { engine: "google", q: "Coffee", num: 1 } },
        mode: "replay",
        fixture: {
            name: "recorded-roundtrip",
            description: "In-memory recorded round-trip check.",
            calls: scrubbed,
        },
    });
    assertEquals(replayed.httpStatus, 200);
    assertEquals(replayed.usage, {
        credits: { default: 1 },
        evidence: { CALL: 1 },
    });
});

Deno.test(`${ID} transport error: redacts query api_key from message and omits raw cause`, async () => {
    const sentinel = "SENTINEL_KEY+WITH/CHARS=99";
    const encoded = encodeURIComponent(sentinel);
    const unit = await testSealedUnit(ID);
    const loaded = await new Engine({
        transport: directTransport({
            params: () => Promise.resolve({ apiKey: sentinel }),
            fetch: (input) =>
                Promise.reject(
                    new TypeError(
                        `error sending request for url (${
                            String(input)
                        }) raw=${sentinel}`,
                    ),
                ),
        }),
    }).load(unit);

    const err = await assertRejects(
        () => loaded.run({ queryParams: { engine: "google", q: "Coffee" } }),
        Error,
    );
    assert(!err.message.includes(sentinel));
    assert(!err.message.includes(encoded));
    assert(err.message.includes("[REDACTED]"));
    assertEquals((err as Error & { cause?: unknown }).cause, undefined);
    const inspected = Deno.inspect(err, { depth: 10, showHidden: true });
    assert(!inspected.includes(sentinel));
    assert(!inspected.includes(encoded));
});

Deno.test({
    name: `${ID} live: search_index with SERPAPI_API_KEY`,
    ignore: liveSkip("serpapi"),
    fn: async () => {
        const unit = await testSealedUnit(ID);
        const result = await runEndpoint({
            unit,
            input: {
                queryParams: {
                    engine: "search_index",
                    q: "Monid connector engine",
                    num: 2,
                },
            },
            mode: "live",
        });
        assertEquals(result.httpStatus, 200);
        assertEquals(result.isProviderError, false);
        assertEquals(result.usage, {
            credits: { default: 1 },
            evidence: { CALL: 1 },
        });
        const out = result.output as Record<string, Json>;
        assert(Array.isArray(out.organic_results));
    },
});
