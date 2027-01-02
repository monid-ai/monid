import { assert, assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json, RunInput } from "@shared/core";
import {
    estimateEndpoint,
    loadFixture,
    runEndpoint,
    testBundle,
    testSealedUnit,
} from "@shared/testing";
import { directTransport, Engine } from "@monid/connector-engine";

/**
 * Provider-wide behaviour of the scrappey connector: the catalog, the
 * `?key=` inject, the lifecycle relay that settles in-band failures with a
 * synthesized status, `fromError`, and the strict schemas that keep
 * `session` off the wire. Endpoint-specific cases (wire bodies, billing,
 * output, gates, live) live in each `endpoints/<name>/endpoint.test.ts`.
 * The fixtures are shared chains under `fixtures/`.
 */

const chains = fromFileUrl(new URL("./fixtures/", import.meta.url));

const IDS = [
    "scrappey#http",
    "scrappey#markdown",
    "scrappey#request",
    "scrappey#screenshot",
];

/** The smallest valid body per endpoint. */
const baseFor = (id: string): Record<string, Json> =>
    id === "scrappey#request" || id === "scrappey#http"
        ? { cmd: "request.get", url: "https://example.com" }
        : { url: "https://example.com" };

const estimate = async (id: string, body: Json) =>
    await estimateEndpoint(await testSealedUnit(id), { body } as RunInput);

// ---------------------------------------------------------------- catalog

Deno.test("scrappey: the four endpoints compile, in the web-scraping category", async () => {
    const bundle = await testBundle();
    const ids = Object.keys(bundle.endpoints)
        .filter((id) => id.startsWith("scrappey#"))
        .sort();
    assertEquals(ids, IDS);
    for (const id of IDS) {
        const doc = bundle.endpoints[id];
        assertEquals(doc.request.url, "https://publisher.scrappey.com/api/v1");
        assertEquals(doc.request.method, "POST");
        assert(doc.meta.categories?.includes("web-scraping"), id);
    }
});

Deno.test("scrappey provenance: auth, lifecycle and error hooks are the provider's, shared by all four", async () => {
    const bundle = await testBundle();
    const docs = IDS.map((id) => bundle.endpoints[id]);
    const keysOf = (doc: (typeof docs)[number]) => ({
        inject: doc.auth.inject.$fn.key,
        start: doc.lifecycle?.start?.$fn.key,
        fromError: doc.output.fromError?.$fn.key,
    });
    const first = keysOf(docs[0]);
    assert(first.start !== undefined, "provider lifecycle.start");
    assert(first.fromError !== undefined, "provider output.fromError");
    for (const [i, doc] of docs.entries()) {
        assertEquals(keysOf(doc), first, IDS[i]);
    }
    // no consolidate: no Scrappey response carries the total
    for (const doc of docs) assertEquals(doc.usage.consolidate, undefined);
});

Deno.test("scrappey: ids are locked", async () => {
    const lock = JSON.parse(
        await Deno.readTextFile(
            fromFileUrl(new URL("../ids.lock.json", import.meta.url)),
        ),
    ) as { endpoints: string[] };
    for (const id of IDS) assert(lock.endpoints.includes(id), id);
});

// ------------------------------------------------------------------- auth

Deno.test("scrappey auth: the key rides ?key=, never a header", async () => {
    for (const id of IDS) {
        const seen: { url: string; headers: Headers }[] = [];
        const engine = new Engine({
            transport: directTransport({
                params: () => Promise.resolve({ apiKey: "test-key" }),
                fetch: (input, init) => {
                    seen.push({
                        url: String(input),
                        headers: new Headers(init?.headers),
                    });
                    return Promise.resolve(
                        new Response(
                            JSON.stringify({
                                solution: { verified: true, type: "browser" },
                                data: "success",
                            }),
                            { status: 200 },
                        ),
                    );
                },
            }),
        });
        const loaded = await engine.load(await testSealedUnit(id));
        await loaded.run({ body: baseFor(id) });
        assertEquals(seen.length, 1, id);
        assertEquals(
            seen[0].url,
            "https://publisher.scrappey.com/api/v1?key=test-key",
            id,
        );
        assertEquals(
            seen[0].headers.get("content-type"),
            "application/json",
            id,
        );
        assertEquals(seen[0].headers.get("authorization"), null, id);
    }
});

// ----------------------------------------------------------------- errors

const failures: [string, number, number, string | undefined][] = [
    // fixture, our status, their status, code
    ["synthetic-blocked", 502, 200, "CODE-0002"],
    ["synthetic-invalid-params", 400, 200, "CODE-0067"],
    ["synthetic-unverified", 502, 200, undefined],
    ["synthetic-webhook-ack", 502, 200, undefined],
    ["synthetic-overloaded", 503, 503, "CODE-0001"],
    ["synthetic-invalid-key", 400, 400, undefined],
    // recorded live: these two are real non-2xx answers
    ["css-selector-no-match", 500, 500, "CODE-0027"],
    ["unknown-cmd", 400, 400, undefined],
];

for (const [fixture, status, theirs, code] of failures) {
    Deno.test(`scrappey failure ${fixture}: ${status}, zero usage on every endpoint`, async () => {
        for (const id of IDS) {
            const result = await runEndpoint({
                unit: await testSealedUnit(id),
                input: { body: baseFor(id) },
                mode: "replay",
                fixture: await loadFixture(`${chains}${fixture}.json`),
            });
            assertEquals(result.httpStatus, status, id);
            assertEquals(result.isProviderError, true, id);
            assertEquals(result.usage, { credits: {}, evidence: {} }, id);
            if (theirs !== status) {
                assertEquals(result.providerHttpStatus, theirs, id);
            }
            const out = result.output as Record<string, unknown>;
            assert(typeof out.message === "string" && out.message !== "", id);
            assertEquals(out.code, code, id);
        }
    });
}

Deno.test("scrappey failure: the JSON envelope becomes {message, code, info, raw}", async () => {
    const fixture = await loadFixture(`${chains}synthetic-blocked.json`);
    const body = fixture.calls[0].res.body as Record<string, Json>;
    const result = await runEndpoint({
        unit: await testSealedUnit("scrappey#request"),
        input: { body: baseFor("scrappey#request") },
        mode: "replay",
        fixture,
    });
    assertEquals(result.output, {
        message: body.error,
        code: "CODE-0002",
        info: body.info,
        raw: body,
    });
});

Deno.test("scrappey failure: a plain-text refusal is the message", async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit("scrappey#request"),
        input: { body: baseFor("scrappey#request") },
        mode: "replay",
        fixture: await loadFixture(`${chains}synthetic-invalid-key.json`),
    });
    assertEquals(result.output, {
        message: "This API key is invalid",
        raw: "This API key is invalid",
    });
});

// ------------------------------------------------------------------ gates

Deno.test("scrappey gates: session and unknown keys never reach the wire", async () => {
    for (const id of IDS) {
        const base = baseFor(id);
        await assertRejects(
            () => estimate(id, { ...base, session: "someone-elses" }),
            Error,
            "INVALID_INPUT",
        );
        await assertRejects(
            () => estimate(id, { ...base, webhook: "https://x.test" }),
            Error,
            "INVALID_INPUT",
        );
    }
});
