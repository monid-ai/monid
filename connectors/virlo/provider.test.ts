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

/**
 * The virlo provider suite. It holds what is true across the seven docs
 * (the rate table, one host and one header, the fn provenance) and replays
 * the six flat reads, which share one shape (PER_CALL, pass-through output,
 * a GET) and are tested here rather than in six near-identical endpoint
 * files. Library search carries its own `endpoint.test.ts`.
 *
 * Virlo reports its charge only in response headers, so there is no
 * `consolidate`: the derived fold is the bill, and the rate table below is
 * the only thing standing between a typo and a wrong bill.
 */

const FIXTURES = fromFileUrl(new URL("./fixtures/", import.meta.url));

/**
 * Virlo's draw per endpoint in credits of $0.01
 * (https://dev.virlo.ai/docs/credits, read 2026-12-04; the live recordings
 * matched these to the credit). Literals on purpose: deriving them from
 * each doc's model would make the test a tautology. A new endpoint must
 * state its row here.
 */
const RATE: Record<string, { kind: string; amount: number }> = {
    "virlo#v1/search/videos": { kind: "PER_UNIT", amount: 5 },
    "virlo#v1/topic-trends/today": { kind: "PER_CALL", amount: 25 },
    "virlo#v1/content-trends": { kind: "PER_CALL", amount: 25 },
    "virlo#v1/hooks/search": { kind: "PER_CALL", amount: 25 },
    "virlo#v1/sounds/trending": { kind: "PER_CALL", amount: 25 },
    "virlo#v1/videos/digest": { kind: "PER_CALL", amount: 25 },
    "virlo#v1/hashtags/{hashtag}/performance": { kind: "PER_CALL", amount: 5 },
};

/** The six flat reads: the recorded input and the fixture it replays. */
const FLAT: Record<string, { input: RunInput; fixture: string }> = {
    "virlo#v1/topic-trends/today": {
        input: {
            queryParams: {
                region: "us",
                limit: 3,
                top_exemplars: 1,
                exclude_category: "politics,news",
            },
        },
        fixture: "topic-trends-today",
    },
    "virlo#v1/content-trends": {
        input: { queryParams: { limit: 2, examples: 1 } },
        fixture: "content-trends",
    },
    "virlo#v1/hooks/search": {
        input: { queryParams: { q: "nobody tells you", limit: 3 } },
        fixture: "hooks-search",
    },
    "virlo#v1/sounds/trending": {
        input: { queryParams: { platform: "tiktok", limit: 3 } },
        fixture: "sounds-trending",
    },
    "virlo#v1/videos/digest": {
        input: { queryParams: { limit: 3 } },
        fixture: "videos-digest",
    },
    "virlo#v1/hashtags/{hashtag}/performance": {
        input: {
            pathParams: { hashtag: "gymtok" },
            queryParams: { start_date: "2026-11-01", end_date: "2026-11-30" },
        },
        fixture: "hashtag-performance",
    },
};

const virloIds = async (): Promise<string[]> =>
    Object.keys((await testBundle()).endpoints)
        .filter((id) => id.startsWith("virlo#"))
        .sort();

const rejects = async (id: string, input: RunInput) =>
    await assertRejects(
        async () => await estimateEndpoint(await testSealedUnit(id), input),
        Error,
        "INVALID_INPUT",
        `${id} ${JSON.stringify(input)}`,
    );

// ---------------------------------------------------------------------------
// the catalog
// ---------------------------------------------------------------------------

Deno.test("virlo docs: the seven ids are exactly the rate table", async () => {
    assertEquals(await virloIds(), Object.keys(RATE).sort());
});

Deno.test("virlo docs: one host, one bearer header, one budget, no meter", async () => {
    const bundle = await testBundle();
    const injectKeys = new Set<string>();
    for (const id of await virloIds()) {
        const doc = bundle.endpoints[id];
        assertEquals(
            doc.request.url,
            `https://api.virlo.ai/${id.split("#")[1]}`,
            id,
        );
        assertEquals(
            bundle.fnTable[doc.auth.inject.$fn.key].provenance,
            "presets#auth.bearer",
            id,
        );
        injectKeys.add(doc.auth.inject.$fn.key);
        assertEquals(doc.timeouts, { requestMs: 60_000, runMs: 75_000 }, id);
        assertEquals(doc.usage.consolidate, undefined, id);
        assertEquals(doc.lifecycle, undefined, id);
        assertEquals(doc.usage.model.kind, RATE[id].kind, id);
        assertEquals(
            (doc.usage.model as { consumes: Json }).consumes,
            { credit: "default", amount: RATE[id].amount },
            id,
        );
        assertEquals(doc.usage.credits, {
            default: { label: "Virlo credits" },
        }, id);
    }
    assertEquals(injectKeys.size, 1);
});

Deno.test("virlo fns: search owns its estimate, evidence and request hook; the flat reads are synthesized", async () => {
    const bundle = await testBundle();
    for (const id of await virloIds()) {
        const doc = bundle.endpoints[id];
        for (const fn of ["estimate", "evidence"] as const) {
            const provenance = bundle.fnTable[doc.usage[fn].$fn.key].provenance;
            if (id === "virlo#v1/search/videos") {
                // The one-page estimate is byte-identical to other
                // connectors' and interns to their entry; the evidence is
                // Virlo's own.
                assert(
                    provenance !== "core#usage.synthesizedEmpty",
                    `${id} ${fn}`,
                );
                if (fn === "evidence") {
                    assert(
                        provenance.startsWith(
                            "connectors/virlo/endpoints/search-videos/",
                        ),
                        `${id} evidence: authored on the endpoint`,
                    );
                }
            } else {
                assertEquals(
                    provenance,
                    "core#usage.synthesizedEmpty",
                    `${id} ${fn}`,
                );
                assertEquals(doc.input.toRequest, undefined, id);
            }
        }
    }
});

Deno.test("virlo meta: every doc names a live docs page and no per-account surface", async () => {
    const bundle = await testBundle();
    for (const id of await virloIds()) {
        const meta = bundle.endpoints[id].meta;
        assert(meta.docsUrl?.startsWith("https://dev.virlo.ai/docs/"), id);
        const text = JSON.stringify(meta);
        for (const word of ["my_research", "agent_id", "webhook", "top-up"]) {
            assert(!text.includes(word), `${id} mentions ${word}`);
        }
    }
});

// ---------------------------------------------------------------------------
// the six flat reads
// ---------------------------------------------------------------------------

for (const [id, { input, fixture }] of Object.entries(FLAT)) {
    Deno.test(`${id} happy (recorded): flat ${RATE[id].amount} credits, body relayed as sent`, async () => {
        const recorded = await loadFixture(`${FIXTURES}${fixture}.json`);
        const result = await runEndpoint({
            unit: await testSealedUnit(id),
            input,
            mode: "replay",
            fixture: recorded,
        });
        assertEquals(result.httpStatus, 200, id);
        assertEquals(result.isProviderError, false, id);
        assertEquals(result.usage, {
            credits: { default: RATE[id].amount },
            evidence: { CALL: 1 },
        }, id);
        assertEquals(result.output, recorded.calls[0].res.body, id);
        assert(
            (result.output as Record<string, Json>).data !== undefined,
            `${id}: the vendor envelope is { data }`,
        );
    });

    Deno.test(`${id} estimate: one flat charge`, async () => {
        assertEquals(
            await estimateEndpoint(await testSealedUnit(id), input),
            { credits: { default: RATE[id].amount }, evidence: { CALL: 1 } },
        );
    });
}

Deno.test("virlo#v1/hooks/search vendor 400 (recorded): returned as data, not charged", async () => {
    const id = "virlo#v1/hooks/search";
    const result = await runEndpoint({
        unit: await testSealedUnit(id),
        input: { queryParams: { limit: 3 } },
        mode: "replay",
        fixture: await loadFixture(`${FIXTURES}hooks-missing-filter.json`),
    });
    assertEquals(result.httpStatus, 400);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test("virlo inputs: strict mirrors refuse what the vendor would 400", async () => {
    await rejects("virlo#v1/videos/digest", {
        queryParams: { platform: "tiktok" },
    });
    await rejects("virlo#v1/videos/digest", { queryParams: { limit: 101 } });
    await rejects("virlo#v1/topic-trends/today", {
        queryParams: { top_exemplars: 21 },
    });
    await rejects("virlo#v1/content-trends", {
        queryParams: { platform: "snapchat" },
    });
    await rejects("virlo#v1/hooks/search", {
        queryParams: { category: "cooking" },
    });
    await rejects("virlo#v1/sounds/trending", {
        queryParams: { sort: "views" },
    });
    await rejects("virlo#v1/hashtags/{hashtag}/performance", {
        pathParams: { hashtag: "#gymtok" },
    });
    await rejects("virlo#v1/hashtags/{hashtag}/performance", {
        pathParams: { hashtag: "gymtok" },
        queryParams: { start_date: "Nov 1" },
    });
});
