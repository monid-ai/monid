import { assert, assertEquals, assertRejects } from "@std/assert";
import type { Json } from "@shared/core";
import { fromFileUrl } from "@std/path";
import {
    assertInputAccepted,
    estimateEndpoint,
    liveSkip,
    loadEndpoint,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const chains = fromFileUrl(new URL("../../fixtures/", import.meta.url));
const ID = "orbit#v3/search";

const run = async (fixture: string, body: Json) =>
    runEndpoint({
        unit: await testSealedUnit(ID),
        input: { body },
        mode: "replay",
        fixture: await loadFixture(`${chains}${fixture}`),
    });

Deno.test("orbit#v3/search: a row seen `enriching` is not a charged build — the receipt settles 2", async () => {
    const result = await run("synthetic-search-async.json", {
        query: "machine learning engineers",
        limit: 12,
    });

    // Live drill, 2026-09-20: twelve index hits, one row `enriching` on the
    // submit and `ready` on the terminal snapshot, receipt 2. Reading that
    // row as a billed build settled 2 + 5.
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 2 },
        evidence: { CREDIT: 2 },
    });
    const output = result.output as Record<string, unknown>;
    assertEquals(output.status, "completed");
    assertEquals((output.results as unknown[]).length, 12);
    assertEquals("billing" in output, false);
});

Deno.test("orbit#v3/search: a build never seen mid-build is still charged — the receipt settles 11", async () => {
    const result = await run("synthetic-search-discovery.json", {
        query: "Ada Fielding",
        candidate_discovery: true,
        limit: 2,
    });

    // Live drill: 1 index hit + 2 discovered people, receipt 11 = 1 + 5 + 5.
    // One of the two went straight to `ready` between ticks, so a fold keyed
    // on observed builds settled 7.
    assertEquals(result.usage, {
        credits: { default: 11 },
        evidence: { CREDIT: 11 },
    });
});

Deno.test("orbit#v3/search: a search answered on the submit settles its receipt without a poll", async () => {
    const result = await run("synthetic-search-indexed.json", {
        query: "machine learning engineers",
        limit: 12,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage, {
        credits: { default: 2 },
        evidence: { CREDIT: 2 },
    });
});

Deno.test("orbit#v3/search: a ZERO receipt settles zero", async () => {
    const result = await run("synthetic-search-empty.json", {
        query: "nobody at all",
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage, { credits: {}, evidence: { CREDIT: 0 } });
});

Deno.test("orbit#v3/search: a terminal status with an OPEN receipt is read again", async () => {
    const result = await run("synthetic-search-receipt-open.json", {
        query: "Ada Fielding",
    });

    // The run is financially terminal when the receipt is. The first
    // terminal read carries consumed 0 and status open; settling there would
    // bill nothing for a search Orbit charged 1 for.
    assertEquals(result.usage, {
        credits: { default: 1 },
        evidence: { CREDIT: 1 },
    });
});

Deno.test("orbit#v3/search: a failed search is ours/theirs, and bills nothing", async () => {
    const result = await run("synthetic-search-failed.json", {
        signals: { phone: "+1-555-0100" },
        candidate_discovery: true,
    });
    assertEquals(result.httpStatus, 500);
    assertEquals(result.providerHttpStatus, 200);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    const output = result.output as Record<string, unknown>;
    assertEquals(output.code, "discovery_unavailable");
    assertEquals(
        output.message,
        "Candidate Discovery could not resolve the signals",
    );
});

Deno.test("orbit#v3/search: a submit-time failure reads like a poll-time one", async () => {
    const result = await run("synthetic-search-failed-on-submit.json", {
        signals: { address: "12 Vine Street" },
    });
    assertEquals(result.httpStatus, 500);
    assertEquals(result.providerHttpStatus, 200);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    const output = result.output as Record<string, unknown>;
    assertEquals(output.code, "signals_unresolvable");
    assertEquals(
        output.message,
        "The address could not be resolved to a person",
    );
});

Deno.test("orbit#v3/search: a failed status LOOKUP keeps the run alive, and Retry-After sets the next tick", async () => {
    const input = { body: { query: "Ada Fielding" } };
    const loaded = await loadEndpoint({
        unit: await testSealedUnit(ID),
        input,
        mode: "replay",
        fixture: await loadFixture(`${chains}synthetic-search-transient.json`),
    });

    // The 599 is the STATUS ROUTE failing, not the search, and it is a 599
    // on purpose: every temporary server failure is one retry class. Its
    // `Retry-After: 7` is seconds.
    const started = await loaded.start(input);
    assert(started.kind === "RUNNING");
    const held = await loaded.poll(input, started.state);
    assert(held.kind === "RUNNING");
    assertEquals(held.pollAfterMs, 7_000);
    const settled = await loaded.poll(input, held.state);
    assert(settled.kind === "COMPLETED");
    assertEquals(settled.httpStatus, 200);
    assertEquals(settled.usage, {
        credits: { default: 1 },
        evidence: { CREDIT: 1 },
    });
});

Deno.test("orbit#v3/search: a vendor refusal is zero-billed data", async () => {
    const result = await run("synthetic-provider-error.json", {
        query: "Ada Fielding",
    });
    assertEquals(result.httpStatus, 402);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(
        (result.output as Record<string, unknown>).code,
        "developer_api_credits_insufficient",
    );
});

Deno.test("orbit#v3/search estimate: the ceiling the caller authorized", async () => {
    // From Orbit's published card — GET
    // https://api.orbitsearch.com/v2/developer/pricing, version 2026-09-17:
    // index_search 1 per 10 results, partial_profile 5, full_profile 10.
    const unit = await testSealedUnit(ID);

    // Defaults bind at the schema: limit 20 ⇒ 2 blocks + 20 partial builds.
    const bare = await estimateEndpoint(unit, { body: { query: "Ada" } });
    assertEquals(bare, {
        credits: { default: 102 },
        evidence: { CREDIT: 102 },
    });

    const deep = await estimateEndpoint(unit, {
        body: { query: "Ada", limit: 100, profile_depth: "full" },
    });
    assertEquals(deep.credits, { default: 1010 });

    // Discovery widens the authorization beyond `limit`: 1 block + 14 x 5.
    const discovering = await estimateEndpoint(unit, {
        body: {
            signals: { email: "ada@northwind-instruments.example" },
            candidate_discovery: true,
            candidate_discovery_limit: 4,
            limit: 10,
        },
    });
    assertEquals(discovering.credits, { default: 71 });
});

Deno.test("orbit#v3/search: one arm per way in, each binding Orbit's defaults with their descriptions", async () => {
    const unit = await testSealedUnit(ID);
    const body = unit.doc.input.schema.body as {
        anyOf?: {
            properties?: Record<
                string,
                { default?: unknown; description?: string }
            >;
            required?: string[];
            additionalProperties?: boolean;
        }[];
    };
    assert(body.anyOf);
    // At least one of `query`, `intent`, `signals`: three strict arms.
    assertEquals(body.anyOf.map((arm) => arm.required), [["query"], [
        "intent",
    ], ["signals"]]);
    for (const arm of body.anyOf) {
        assert(arm.properties);
        assertEquals(arm.additionalProperties, false);
        assertEquals(arm.properties.limit.default, 20);
        assertEquals(arm.properties.profile_depth.default, "partial");
        assertEquals(arm.properties.candidate_discovery.default, false);
        assertEquals(arm.properties.candidate_discovery_limit.default, 10);
        assertEquals(arm.properties.include_profile.default, true);
        // `.unwrap()` keeps a description that sits inside `.optional()`.
        for (
            const field of [
                "limit",
                "profile_depth",
                "candidate_discovery",
                "candidate_discovery_limit",
                "include_profile",
            ]
        ) assert(arm.properties[field].description, `${field} is described`);
    }
    // Full-depth builds were measured at 24 to 27 minutes.
    assert(unit.doc.timeouts.runMs >= 27 * 60_000);
});

Deno.test("orbit#v3/search: the gate rejects a body with none of query, intent or signals", async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${chains}synthetic-search-indexed.json`);
    await assertRejects(
        () =>
            runEndpoint({
                unit,
                input: { body: { limit: 5 } },
                mode: "replay",
                fixture,
            }),
        Error,
        "INVALID_INPUT",
    );
    await assertInputAccepted({
        unit,
        input: { body: { intent: { names: ["Ada Fielding"] }, limit: 5 } },
        mode: "replay",
        fixture,
    });
});

Deno.test("orbit#v3/search: the gate rejects limit 101, and passes 100", async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${chains}synthetic-search-indexed.json`);
    await assertRejects(
        () =>
            runEndpoint({
                unit,
                input: { body: { query: "Ada", limit: 101 } },
                mode: "replay",
                fixture,
            }),
        Error,
        "INVALID_INPUT",
    );
    await assertInputAccepted({
        unit,
        input: { body: { query: "Ada", limit: 100 } },
        mode: "replay",
        fixture,
    });
});

Deno.test("orbit#v3/search: the gate rejects what the published contract does not carry", async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${chains}synthetic-search-indexed.json`);
    const rejected = (body: Json) =>
        assertRejects(
            () =>
                runEndpoint({ unit, input: { body }, mode: "replay", fixture }),
            Error,
            "INVALID_INPUT",
        );

    // The published contract carries none of these.
    await rejected({
        query: "Ada",
        signals: { face_source: { image_url: "https://x.example/a.jpg" } },
    });
    await rejected({ query: "Ada", webhooks: true });
    // Would override the engine's Idempotency-Key, in a namespace every
    // caller on the broker's one API key shares.
    await rejected({ query: "Ada", request_id: "search-ml-sf-001" });

    await assertInputAccepted({
        unit,
        input: { body: { query: "Ada", signals: { usernames: ["ada"] } } },
        mode: "replay",
        fixture,
    });
});

Deno.test({
    name: "orbit#v3/search live: a named person settles on Orbit's receipt",
    ignore: liveSkip("orbit"),
    fn: async () => {
        const unit = await testSealedUnit(ID);
        const result = await runEndpoint({
            unit,
            input: { body: { query: "Sam Altman", limit: 1 } },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        const pools = Object.keys(result.usage.credits);
        assert(pools.length === 0 || pools.join() === "default", pools.join());
        const output = result.output as Record<string, unknown>;
        assert(Array.isArray(output.results));
    },
});

Deno.test("orbit search waits for completion across queued and pending responses", async () => {
    const fixture = await loadFixture(`${chains}synthetic-search-async.json`);
    for (const [index, status] of ["queued", "pending"].entries()) {
        const body = fixture.calls[index].res.body as Record<string, Json>;
        body.status = status;
        delete body.billing;
    }
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: { body: { query: "machine learning engineers", limit: 12 } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals((result.output as Record<string, Json>).status, "completed");
    assertEquals(result.usage, {
        credits: { default: 2 },
        evidence: { CREDIT: 2 },
    });
});

Deno.test("orbit#v3/search: `completed_with_errors` on the submit is terminal — the receipt settles 2", async () => {
    const fixture = await loadFixture(`${chains}synthetic-search-indexed.json`);
    (fixture.calls[0].res.body as Record<string, Json>).status =
        "completed_with_errors";
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: { body: { query: "machine learning engineers", limit: 12 } },
        mode: "replay",
        fixture,
    });
    // `SearchSnapshot.status` lists it: the search delivered people and
    // Orbit charged for them. Polling on would end TIMED_OUT, billed 0.
    assertEquals(result.httpStatus, 200);
    assertEquals(
        (result.output as Record<string, Json>).status,
        "completed_with_errors",
    );
    assertEquals(result.usage, {
        credits: { default: 2 },
        evidence: { CREDIT: 2 },
    });
});

Deno.test("orbit#v3/search: `completed_with_errors` on a poll is terminal — the receipt settles 2", async () => {
    const fixture = await loadFixture(`${chains}synthetic-search-async.json`);
    (fixture.calls[2].res.body as Record<string, Json>).status =
        "completed_with_errors";
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: { body: { query: "machine learning engineers", limit: 12 } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage, {
        credits: { default: 2 },
        evidence: { CREDIT: 2 },
    });
});

Deno.test("orbit#v3/search: a failed search ends at once, even with its receipt still open", async () => {
    const fixture = await loadFixture(`${chains}synthetic-search-failed.json`);
    const body = fixture.calls[1].res.body as Record<string, Json>;
    body.billing = {
        ...(body.billing as Record<string, Json>),
        status: "open",
    };
    // The chain holds no further read: polling on would fail the replay.
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: {
            body: {
                signals: { phone: "+1-555-0100" },
                candidate_discovery: true,
            },
        },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 500);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test("orbit#v3/search: a status outside the contract, or none, keeps polling — recorded once per status", async () => {
    const fixture = await loadFixture(`${chains}synthetic-search-async.json`);
    const [submit, running, settled] = fixture.calls;
    const at = (status: string | undefined) => {
        const call = structuredClone(running);
        const body = call.res.body as Record<string, Json>;
        if (status === undefined) delete body.status;
        else body.status = status;
        return call;
    };
    (submit.res.body as Record<string, Json>).status = "queued";
    fixture.calls = [
        submit,
        at("pending"),
        at("pending"),
        at("queued"),
        at(undefined),
        settled,
    ];
    const input = { body: { query: "machine learning engineers", limit: 12 } };
    const loaded = await loadEndpoint({
        unit: await testSealedUnit(ID),
        input,
        mode: "replay",
        fixture,
    });

    // The run keeps polling through every unlisted status, and the state
    // records each one once: neither the second `pending` nor the return to
    // `queued` adds to it. The warning is logged where an entry is added.
    let tick = await loaded.start(input);
    const recorded = [];
    for (let i = 0; i < 5; i++) {
        assert(tick.kind === "RUNNING", `tick ${i}`);
        recorded.push(
            (tick.state.data as Record<string, Json> | undefined)?.unlisted,
        );
        tick = await loaded.poll(input, tick.state);
    }
    assertEquals(recorded, [
        ["queued"],
        ["queued", "pending"],
        ["queued", "pending"],
        ["queued", "pending"],
        ["queued", "pending", null],
    ]);
    assert(tick.kind === "COMPLETED");
    assertEquals(tick.httpStatus, 200);
    assertEquals(tick.usage, {
        credits: { default: 2 },
        evidence: { CREDIT: 2 },
    });
});

Deno.test("orbit#v3/search: `running` and a settled delivery record no unlisted status", async () => {
    const input = { body: { query: "machine learning engineers", limit: 12 } };
    const loaded = await loadEndpoint({
        unit: await testSealedUnit(ID),
        input,
        mode: "replay",
        fixture: await loadFixture(`${chains}synthetic-search-async.json`),
    });
    let tick = await loaded.start(input);
    while (tick.kind === "RUNNING") {
        assertEquals(
            (tick.state.data as Record<string, Json> | undefined)?.unlisted,
            undefined,
        );
        tick = await loaded.poll(input, tick.state);
    }
    assertEquals(tick.httpStatus, 200);
});

Deno.test("orbit#v3/search: a delivered search without a receipt is read again until the receipt settles", async () => {
    // queued, no receipt → completed, no receipt → completed, settled 2.
    // `SearchSnapshot.billing` is optional and the contract never says a
    // search without one is free, so the second read must not settle.
    const fixture = await loadFixture(`${chains}synthetic-search-async.json`);
    const [submit, poll] = fixture.calls;
    const submitBody = submit.res.body as Record<string, Json>;
    submitBody.status = "queued";
    delete submitBody.billing;
    const pollBody = poll.res.body as Record<string, Json>;
    pollBody.status = "completed";
    delete pollBody.billing;
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: { body: { query: "machine learning engineers", limit: 12 } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage, {
        credits: { default: 2 },
        evidence: { CREDIT: 2 },
    });
});

Deno.test("orbit#v3/search: a submit without a receipt, then a receipt status Orbit does not list, keep the search polling", async () => {
    const fixture = await loadFixture(`${chains}synthetic-search-async.json`);
    const [submit, poll] = fixture.calls;
    const submitBody = submit.res.body as Record<string, Json>;
    submitBody.status = "completed";
    delete submitBody.billing;
    const pollBody = poll.res.body as Record<string, Json>;
    pollBody.status = "completed";
    pollBody.billing = {
        ...(pollBody.billing as Record<string, Json>),
        status: "pending",
    };
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: { body: { query: "machine learning engineers", limit: 12 } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.usage, {
        credits: { default: 2 },
        evidence: { CREDIT: 2 },
    });
});
