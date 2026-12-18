import { assert, assertAlmostEquals, assertEquals } from "@std/assert";
import { fromFileUrl } from "@std/path";
import {
    assertInputAccepted,
    estimateEndpoint,
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";
import { directTransport, Engine } from "@monid/connector-engine";

const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));

Deno.test("exa#search allows time for deep search types", async () => {
    const unit = await testSealedUnit("exa#search");
    assertEquals(unit.doc.timeouts, { requestMs: 60_000, runMs: 70_000 });
});

Deno.test("exa#search happy: costDollars claim wins (fold rides as mismatch), receipt consolidated away", async () => {
    const unit = await testSealedUnit("exa#search");
    const fixture = await loadFixture(`${fixturesDir}happy.json`);
    const result = await runEndpoint({
        unit,
        input: {
            body: {
                query: "latest advances in solid-state batteries",
                numResults: 3,
            },
        },
        mode: "replay",
        fixture,
    });

    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    // D27 claim-wins: the fixture's costDollars.total ($0.005) is the
    // vendor's own meter — usage.credits IS that claim. Our pinned fold
    // says $0.007 (no `type` ⇒ the binding's "auto" ⇒ the standard_search
    // cell; 3 results inside the included 10), which disagrees beyond
    // 1e-9 — the fold rides out as mismatch.derived, said, never failing
    // the run.
    assertEquals(result.usage, {
        credits: { default: 0.005 },
        evidence: { standard_search: 1 },
        mismatch: { derived: { default: 0.007 } },
    });
    // usage.consolidate ran (engine-executed, same for every operator):
    // the vendor billing field is absorbed out of the payload, the rest
    // of the envelope rides through untouched
    const output = result.output as Record<string, unknown>;
    assertEquals("costDollars" in output, false);
    assertEquals(output.requestId, "b5947044c4b78efa9552430b7ca5cf94");
    assertEquals((output.results as unknown[]).length, 3);
});

Deno.test("exa#search provider error: 401 is data, zero usage", async () => {
    const unit = await testSealedUnit("exa#search");
    const fixture = await loadFixture(`${fixturesDir}provider-error.json`);
    const result = await runEndpoint({
        unit,
        input: { body: { query: "anything" } },
        mode: "replay",
        fixture,
    });

    assertEquals(result.httpStatus, 401);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    // raw body passes through untouched on provider error
    assertEquals(result.output, {
        error: "x-api-key header is invalid",
        tag: "UNAUTHORIZED",
    });
});

Deno.test("exa#search: `stream` is not exposed, and stripped defensively before send", async () => {
    const unit = await testSealedUnit("exa#search");
    // not exposed: absent from the compiled input schema
    const properties = unit.doc.input.schema.body?.properties as Record<
        string,
        unknown
    >;
    assert(
        !("stream" in properties),
        "stream must not be in the caller-facing schema",
    );
    // defense-in-depth: a pasted v1 payload with stream still validates through
    // (non-strict schema) and toRequest strips it before the wire call
    const fixture = await loadFixture(`${fixturesDir}happy.json`);
    const result = await runEndpoint({
        unit,
        input: {
            body: {
                query: "latest advances in solid-state batteries",
                numResults: 3,
                stream: true,
            },
        },
        mode: "replay",
        fixture,
    });
    assertEquals(result.isProviderError, false);
});

Deno.test("exa#search category: publication and the older research paper are accepted", async () => {
    const unit = await testSealedUnit("exa#search");
    for (const category of ["publication", "research paper"]) {
        await assertInputAccepted({
            unit,
            input: { body: { query: "q", category } },
            mode: "replay",
        });
    }
});

/** What Exa's `lite` type accepts, as Exa documents it
 *  (https://exa.ai/docs/search/quickstart#lite, read 2026-12-17). Any other
 *  parameter gets a 400 INVALID_REQUEST_BODY under lite. This is Exa's
 *  contract, not exa#search/lite's schema: that endpoint also leaves out
 *  contents.snapshotAsOf and compliance, which lite does accept. */
const EXA_LITE_ACCEPTS = [
    "query",
    "objective",
    "userIdentifier",
    "metadata",
    "category",
    "numResults",
    "contents.highlights",
    "contents.text",
    "contents.snapshotAsOf",
    "userLocation",
    "includeDomains",
    "excludeDomains",
    "startPublishedDate",
    "endPublishedDate",
    "moderation",
    "compliance",
    "decisions",
];

Deno.test("exa#search lite note: names every exposed parameter lite rejects, and where each one goes", async () => {
    const unit = await testSealedUnit("exa#search");
    const note = (unit.doc.meta.notes ?? []).find((n) =>
        n.startsWith("type lite rejects ")
    );
    assert(note, "exa#search must carry the lite note");
    const listed = note.slice("type lite rejects ".length)
        .split(" with a 400")[0]
        .split(/, | and /);
    // every parameter exa#search exposes (besides `type` itself) that Exa
    // does not accept under lite: a newly exposed one must be named here
    const body = unit.doc.input.schema.body?.properties as Record<
        string,
        { properties?: Record<string, unknown> }
    >;
    const exposed = Object.keys(body).flatMap((key) =>
        key === "contents"
            ? Object.keys(body.contents.properties ?? {}).map((sub) =>
                `contents.${sub}`
            )
            : [key]
    );
    const rejected = exposed.filter((key) =>
        key !== "type" && !EXA_LITE_ACCEPTS.includes(key)
    );
    assertEquals([...listed].sort(), [...rejected].sort());
    // additionalQueries only works with a deep type, so it is not sent to auto
    assert(
        note.endsWith(
            "Use type auto for these, except additionalQueries, which " +
                "works only with deep-lite and deep.",
        ),
    );
});

Deno.test("exa#search: the `stream` strip is top-level only — caller schemas keep their `stream` properties", async () => {
    const unit = await testSealedUnit("exa#search");
    const fixture = await loadFixture(`${fixturesDir}happy.json`);
    const response = fixture.calls[0].res;
    const sent: unknown[] = [];
    const loaded = await new Engine({
        transport: directTransport({
            params: () => Promise.resolve({ apiKey: "test-key" }),
            fetch: (_url, init) => {
                sent.push(JSON.parse(String(init?.body)));
                return Promise.resolve(
                    Response.json(response.body, { status: response.status }),
                );
            },
        }),
    }).load(unit);
    const streamProperty = {
        type: "object",
        properties: { stream: { type: "string" } },
        required: ["stream"],
    };
    await loaded.run({
        body: {
            query: "rivers that feed into the Danube",
            numResults: 3,
            stream: true,
            outputSchema: streamProperty,
            contents: { summary: { schema: streamProperty } },
        },
    });
    assertEquals(sent.length, 1);
    const body = sent[0] as Record<string, unknown>;
    assert(!("stream" in body), "top-level stream must be stripped");
    assertEquals(body.outputSchema, streamProperty);
    assertEquals(body.contents, { summary: { schema: streamProperty } });
});

Deno.test({
    name: "exa#search live (gated on EXA_API_KEY)",
    ignore: liveSkip("exa"),
    fn: async () => {
        const unit = await testSealedUnit("exa#search");
        const result = await runEndpoint({
            unit,
            input: {
                body: {
                    query: "deno 2 workspace monorepo guide",
                    numResults: 2,
                },
            },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        // no `type` ⇒ "auto" ⇒ the standard_search cell; 2 results ⇒
        // nothing above the included 10. credits can't be pinned live:
        // exa's own costDollars claim WINS (D27) — assert the pool
        // settled instead.
        assertEquals(result.usage.evidence, { standard_search: 1 });
        assertEquals(typeof result.usage.credits.default, "number");
        // consolidated — the vendor billing field left the payload
        assert(!("costDollars" in (result.output as Record<string, unknown>)));
    },
});

Deno.test("exa#search estimate: the base price follows `type`", async () => {
    const unit = await testSealedUnit("exa#search");
    // Search rates: https://exa.ai/pricing, checked 2026-11-03; see provider.ts for live-only types.
    const cases: Array<[string | undefined, string, number]> = [
        [undefined, "standard_search", 0.007], // binding default "auto"
        ["auto", "standard_search", 0.007],
        ["fast", "standard_search", 0.007],
        ["lite", "lite_search", 0.004],
        ["instant", "lite_search", 0.004],
        ["neural", "lite_search", 0.004],
        ["deep-lite", "deep_search", 0.012],
        ["deep", "deep_search", 0.012],
        ["deep-reasoning", "deep_reasoning_search", 0.015],
    ];
    for (const [type, cell, dollars] of cases) {
        const usage = await estimateEndpoint(unit, {
            body: { query: "q", ...(type ? { type } : {}) },
        });
        assertEquals(usage.evidence, { [cell]: 1 }, String(type));
        assertAlmostEquals(usage.credits.default, dollars, 1e-9, String(type));
    }
});

Deno.test("exa#search estimate: extra results and summaries add $0.001 each", async () => {
    const unit = await testSealedUnit("exa#search");
    // instant, 12 results, a summary on each: 0.004 + 2 × 0.001 + 12 × 0.001
    // (matches the vendor's live costDollars.total of $0.018, 2026-11-02)
    const usage = await estimateEndpoint(unit, {
        body: {
            query: "q",
            type: "instant",
            numResults: 12,
            contents: { summary: {} },
        },
    });
    assertEquals(usage.evidence, {
        lite_search: 1,
        additional_result: 2,
        summary: 12,
    });
    assertAlmostEquals(usage.credits.default, 0.018, 1e-9);
});

Deno.test("exa#search settle: without a receipt, summaries are counted on delivered results", async () => {
    const unit = await testSealedUnit("exa#search");
    const fixture = await loadFixture(
        `${fixturesDir}synthetic-summaries.json`,
    );
    const result = await runEndpoint({
        unit,
        input: {
            body: {
                query: "sodium-ion battery cost reports",
                type: "instant",
                numResults: 12,
                contents: { summary: {} },
            },
        },
        mode: "replay",
        fixture,
    });

    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    // No costDollars receipt, so the fold settles on what was delivered:
    // 11 results (1 above the included 10), 3 of them with a summary —
    // $0.004 + $0.001 + $0.003. Counting requested summaries (12) or every
    // returned row (11) would change the summary count and the credits.
    assertEquals(result.usage, {
        credits: { default: 0.008 },
        evidence: { lite_search: 1, additional_result: 1, summary: 3 },
    });
});
