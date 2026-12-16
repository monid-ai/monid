import { assert, assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json, RunInput } from "@shared/core";
import type { Fixture } from "@shared/testing";
import {
    estimateEndpoint,
    liveSkip,
    loadFixture,
    runEndpoint,
    testBundle,
    testSealedUnit,
} from "@shared/testing";

/**
 * The virlo provider suite. It holds what is true across the fifteen docs
 * (the rate table, one host and one header, the fn provenance) and replays
 * the twelve flat reads, which share one shape (PER_CALL, pass-through
 * output, a GET) and are tested here rather than in twelve near-identical
 * endpoint files. The two library searches and the research-agent job carry
 * their own `endpoint.test.ts`.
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
    "virlo#v1/search/creators": { kind: "PER_UNIT", amount: 5 },
    "virlo#v1/content-trends/{id}": { kind: "PER_CALL", amount: 5 },
    "virlo#v1/topic-trends/emerging": { kind: "PER_CALL", amount: 25 },
    "virlo#v1/sounds/breakout": { kind: "PER_CALL", amount: 25 },
    "virlo#v1/sounds/search": { kind: "PER_CALL", amount: 10 },
    "virlo#v1/hooks/trending": { kind: "PER_CALL", amount: 25 },
    "virlo#v1/hashtags": { kind: "PER_CALL", amount: 5 },
    // 50 per run, plus 100 with Data Intelligence (the composite's lines)
    "virlo#v1/agents": { kind: "COMPOSITE", amount: 50 },
};

/** The research-agent job's composite lines, as literals. */
const AGENT_LINES = {
    run: { kind: "PER_CALL", consumes: { credit: "default", amount: 50 } },
    data_intelligence: {
        kind: "PER_UNIT",
        unit: "RESULT",
        consumes: { credit: "default", amount: 100 },
    },
};

/** The endpoints that own their estimate and evidence. */
const METERED = [
    "virlo#v1/search/videos",
    "virlo#v1/search/creators",
    "virlo#v1/agents",
];

/** The twelve flat reads: the recorded input and the fixture it replays. */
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
    "virlo#v1/content-trends/{id}": {
        input: { pathParams: { id: "205" } },
        fixture: "content-trend",
    },
    "virlo#v1/topic-trends/emerging": {
        input: { queryParams: { region: "us", limit: 3, top_exemplars: 1 } },
        fixture: "topic-trends-emerging",
    },
    "virlo#v1/sounds/breakout": {
        input: { queryParams: { platform: "tiktok", limit: 3 } },
        fixture: "sounds-breakout",
    },
    "virlo#v1/sounds/search": {
        input: { queryParams: { q: "espresso", limit: 3 } },
        fixture: "sounds-search",
    },
    "virlo#v1/hooks/trending": {
        input: { queryParams: { limit: 3 } },
        fixture: "hooks-trending",
    },
    "virlo#v1/hashtags": {
        input: {
            queryParams: {
                start_date: "2026-11-01",
                end_date: "2026-11-30",
                limit: 3,
            },
        },
        fixture: "hashtags-top",
    },
};

/** A recorded call answered with a vendor 400 instead: zero-billed data. */
const as400 = (fixture: Fixture): Fixture => {
    const copy = structuredClone(fixture);
    copy.calls[0].res.status = 400;
    copy.calls[0].res.body = {
        error: { code: "bad_request", message: "Invalid parameters" },
    };
    return copy;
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

Deno.test("virlo docs: the fifteen ids are exactly the rate table", async () => {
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
        assertEquals(doc.usage.consolidate, undefined, id);
        assertEquals(doc.usage.model.kind, RATE[id].kind, id);
        if (id === "virlo#v1/agents") {
            // the one async job: a lifecycle, and a run budget sized to it
            assert(doc.lifecycle?.start && doc.lifecycle.poll, id);
            assert(doc.lifecycle.stop, id);
            assertEquals(doc.timeouts, {
                requestMs: 60_000,
                runMs: 3_600_000,
                pollMs: 30_000,
            }, id);
            const components =
                (doc.usage.model as { components: Record<string, Json> })
                    .components;
            for (const [line, want] of Object.entries(AGENT_LINES)) {
                const got = components[line] as Record<string, Json>;
                assertEquals(got.kind, want.kind, `${id} ${line}`);
                assertEquals(got.consumes, want.consumes, `${id} ${line}`);
            }
            assertEquals(Object.keys(components).sort(), [
                "data_intelligence",
                "run",
            ]);
        } else {
            assertEquals(doc.lifecycle, undefined, id);
            assertEquals(
                doc.timeouts,
                { requestMs: 60_000, runMs: 75_000 },
                id,
            );
            assertEquals(
                (doc.usage.model as { consumes: Json }).consumes,
                { credit: "default", amount: RATE[id].amount },
                id,
            );
        }
        assertEquals(doc.usage.credits, {
            default: { label: "Virlo credits" },
        }, id);
    }
    assertEquals(injectKeys.size, 1);
});

Deno.test("virlo fns: the searches and the agent job own their estimate, evidence and request hook; the flat reads are synthesized", async () => {
    const bundle = await testBundle();
    for (const id of await virloIds()) {
        const doc = bundle.endpoints[id];
        for (const fn of ["estimate", "evidence"] as const) {
            const provenance = bundle.fnTable[doc.usage[fn].$fn.key].provenance;
            if (METERED.includes(id)) {
                // The one-page estimate is byte-identical across the two
                // searches (and other connectors') and interns to one
                // entry; each evidence is the endpoint's own.
                assert(
                    provenance !== "core#usage.synthesizedEmpty",
                    `${id} ${fn}`,
                );
                assert(doc.input.toRequest, `${id} pins its request`);
                if (fn === "evidence") {
                    assert(
                        provenance.startsWith("connectors/virlo/endpoints/"),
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
        for (
            const word of [
                "my_research",
                "agent_id",
                "webhook",
                "top-up",
                "cadence",
            ]
        ) {
            assert(!text.includes(word), `${id} mentions ${word}`);
        }
    }
});

// ---------------------------------------------------------------------------
// the twelve flat reads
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

    Deno.test(`${id} vendor 4xx: returned as data, not charged`, async () => {
        const result = await runEndpoint({
            unit: await testSealedUnit(id),
            input,
            mode: "replay",
            fixture: as400(await loadFixture(`${FIXTURES}${fixture}.json`)),
        });
        assertEquals(result.httpStatus, 400, id);
        assertEquals(result.isProviderError, true, id);
        assertEquals(result.usage, { credits: {}, evidence: {} }, id);
    });

    Deno.test(`${id} estimate: one flat charge`, async () => {
        assertEquals(
            await estimateEndpoint(await testSealedUnit(id), input),
            { credits: { default: RATE[id].amount }, evidence: { CALL: 1 } },
        );
    });

    Deno.test({
        name: `${id} live (gated on VIRLO_CREDENTIALS_API_KEY)`,
        ignore: liveSkip("virlo"),
        fn: async () => {
            const result = await runEndpoint({
                unit: await testSealedUnit(id),
                input,
                mode: "live",
            });
            assertEquals(
                result.isProviderError,
                false,
                JSON.stringify(result.output),
            );
            assert(
                (result.output as Record<string, Json>).data !== undefined,
                `${id}: the vendor envelope is { data }`,
            );
            assertEquals(result.usage.evidence, { CALL: 1 }, id);
        },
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
    await rejects("virlo#v1/content-trends/{id}", {
        pathParams: { id: "abc" },
    });
    await rejects("virlo#v1/topic-trends/emerging", {
        queryParams: { limit: 51 },
    });
    await rejects("virlo#v1/sounds/search", { queryParams: { q: "ab" } });
    // the vendor's token rule: a run of 3 letters, digits or underscores
    await rejects("virlo#v1/sounds/search", { queryParams: { q: "a b c" } });
    await rejects("virlo#v1/sounds/search", { queryParams: { q: "!!!!" } });
    await rejects("virlo#v1/hooks/search", { queryParams: { q: "a b c" } });
    await rejects("virlo#v1/hashtags", {
        queryParams: { start_date: "2026-02-30", end_date: "2026-03-30" },
    });
    await rejects("virlo#v1/sounds/search", { queryParams: {} });
    await rejects("virlo#v1/sounds/breakout", {
        queryParams: { min_recent: 0 },
    });
    await rejects("virlo#v1/hooks/trending", { queryParams: { days: 10 } });
    await rejects("virlo#v1/hashtags", {
        queryParams: { start_date: "2026-11-01" },
    });
    await rejects("virlo#v1/hashtags", {
        queryParams: {
            start_date: "2026-11-01",
            end_date: "2026-11-30",
            order_by: "likes",
        },
    });
});

Deno.test("virlo inputs: the search-text rule keeps real phrases in any script", async () => {
    for (
        const q of ["nobody tells you", "espresso", "a b cde", "日本語", "été"]
    ) {
        for (const id of ["virlo#v1/hooks/search", "virlo#v1/sounds/search"]) {
            assertEquals(
                await estimateEndpoint(await testSealedUnit(id), {
                    queryParams: { q },
                }),
                {
                    credits: { default: RATE[id].amount },
                    evidence: { CALL: 1 },
                },
                `${id} ${q}`,
            );
        }
    }
});
