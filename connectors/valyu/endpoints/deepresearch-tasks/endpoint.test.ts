import {
    assert,
    assertAlmostEquals,
    assertEquals,
    assertRejects,
} from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json } from "@shared/core";
import { directTransport, Engine } from "@monid/connector-engine";
import {
    estimateEndpoint,
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const fixturesDir = fromFileUrl(new URL("../../fixtures/", import.meta.url));
const ID = "valyu#v1/deepresearch/tasks";

Deno.test(`${ID}: async submit -> poll -> completed settles USD cost and strips top-level receipts only`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(
        `${fixturesDir}synthetic-deepresearch-task-ok.json`,
    );
    const result = await runEndpoint({
        unit,
        input: {
            body: {
                query: "Analyze quantum error correction milestones",
                mode: "standard",
            },
        },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 0.625 },
        evidence: { CREDIT: 625_000_000 },
    });
    const output = result.output as Record<string, Json>;
    assertEquals(output.deepresearch_id, "dr_synth_01");
    assertEquals(output.status, "completed");
    assertEquals(output.editable, true);
    assertEquals(output.version, 1);
    for (
        const key of [
            "cost",
            "cost_credits",
            "cost_detail",
            "cost_breakdown",
            "cost_breakdown_credits",
        ]
    ) {
        assertEquals(key in output, false, `${key} should be stripped`);
    }
    // Nested metadata fields named `cost` must stay intact.
    const sources = output.sources as Record<string, Json>[];
    assertEquals(
        (sources[0].metadata as Record<string, Json>).cost,
        99,
    );
});

Deno.test(`${ID}: cost_detail precedence, zero receipt, missing receipt fallback, invalid receipt fail-closed`, async () => {
    const unit = await testSealedUnit(ID);

    // cost_detail.total_usd wins over cost when both exist.
    const withDetail = await loadFixture(
        `${fixturesDir}synthetic-deepresearch-task-ok.json`,
    );
    const detailBody = withDetail.calls[2].res.body as Record<string, Json>;
    detailBody.cost = 0.625;
    (detailBody.cost_detail as Record<string, Json>).total_usd = 1.2625;
    const detailRes = await runEndpoint({
        unit,
        input: { body: { query: "test", mode: "standard" } },
        mode: "replay",
        fixture: withDetail,
    });
    assertEquals(detailRes.usage, {
        credits: { default: 1.2625 },
        evidence: { CREDIT: 1_262_500_000 },
    });

    // Explicit zero receipt wins (does not fall back to base mode price).
    const zeroFixture = await loadFixture(
        `${fixturesDir}synthetic-deepresearch-task-ok.json`,
    );
    const zeroBody = zeroFixture.calls[2].res.body as Record<string, Json>;
    delete zeroBody.cost_detail;
    zeroBody.cost = 0;
    const zeroRes = await runEndpoint({
        unit,
        input: { body: { query: "test", mode: "heavy" } },
        mode: "replay",
        fixture: zeroFixture,
    });
    assertEquals(zeroRes.usage, { credits: {}, evidence: { CREDIT: 0 } });

    // Missing receipt falls back to documented mode base + extra URLs +
    // completed billable deliverables (failed deliverables excluded).
    const missingFixture = await loadFixture(
        `${fixturesDir}synthetic-deepresearch-task-ok.json`,
    );
    const missingBody = missingFixture.calls[2].res.body as Record<
        string,
        Json
    >;
    delete missingBody.cost_detail;
    delete missingBody.cost;
    missingBody.research_mode = "instant";
    missingBody.deliverables = [
        { type: "xlsx", status: "completed" },
        { type: "xlsx", status: "failed" },
        { type: "csv", status: "completed" },
        { type: "json", status: "completed" },
    ];
    const missingRes = await runEndpoint({
        unit,
        input: {
            body: {
                query: "test",
                mode: "instant",
                urls: Array.from(
                    { length: 11 },
                    (_, i) => `https://example.com/u${i}`,
                ),
            },
        },
        mode: "replay",
        fixture: missingFixture,
    });
    // instant ($0.05) + 1 extra URL ($0.05) + 1 completed xlsx ($0.34375)
    // + 1 csv (free) + 1 extra json ($0.09375) = $0.5375
    assertAlmostEquals(missingRes.usage.credits.default, 0.5375, 1e-9);
    assertEquals(missingRes.usage.evidence, { CREDIT: 537_500_000 });

    // Negative or non-numeric receipt fails closed with FN_CONTRACT.
    for (const badCost of [-0.5, "0.625", null]) {
        const badFixture = await loadFixture(
            `${fixturesDir}synthetic-deepresearch-task-ok.json`,
        );
        const badBody = badFixture.calls[2].res.body as Record<string, Json>;
        delete badBody.cost_detail;
        badBody.cost = badCost;
        await assertRejects(
            () =>
                runEndpoint({
                    unit,
                    input: { body: { query: "test", mode: "standard" } },
                    mode: "replay",
                    fixture: badFixture,
                }),
            Error,
            "FN_CONTRACT",
        );
    }
});

Deno.test(`${ID}: failed tasks never bill even when cost is nonzero; provider errors on submit never bill`, async () => {
    const unit = await testSealedUnit(ID);
    const failFixture = await loadFixture(
        `${fixturesDir}synthetic-deepresearch-task-failed.json`,
    );
    const failRes = await runEndpoint({
        unit,
        input: { body: { query: "test", mode: "standard" } },
        mode: "replay",
        fixture: failFixture,
    });
    assertEquals(failRes.httpStatus, 500);
    assertEquals(failRes.providerHttpStatus, 200);
    assertEquals(failRes.isProviderError, true);
    assertEquals(failRes.usage, { credits: {}, evidence: {} });
    assertEquals(
        (failRes.output as Record<string, Json>).error_code,
        "search.sources_not_entitled",
    );

    // Submit HTTP 402 / 503 returns error-as-data with zero usage.
    for (const status of [400, 401, 402, 403, 429, 503]) {
        const errFixture = await loadFixture(
            `${fixturesDir}synthetic-deepresearch-error.json`,
        );
        errFixture.calls[0].req.method = "POST";
        errFixture.calls[0].res.status = status;
        const res = await runEndpoint({
            unit,
            input: { body: { query: "test", mode: "standard" } },
            mode: "replay",
            fixture: errFixture,
        });
        assertEquals(res.httpStatus, status);
        assertEquals(res.isProviderError, true);
        assertEquals(res.usage, { credits: {}, evidence: {} });
    }
});

Deno.test(`${ID}: transient poll 429/503 retries; external cancel settles paid vs free; awaiting_input fails cleanly`, async () => {
    const unit = await testSealedUnit(ID);

    // Transient 429 + 503 during poll do not abandon the live task.
    let step = 0;
    const engine = new Engine({
        sleep: () => Promise.resolve(),
        transport: directTransport({
            params: () => Promise.resolve({ apiKey: "test-key" }),
            fetch: (url, init) => {
                step++;
                assertEquals(
                    new Headers(init?.headers).get("x-api-key"),
                    "test-key",
                );
                if (step === 1) {
                    assertEquals(
                        String(url),
                        "https://api.valyu.ai/v1/deepresearch/tasks",
                    );
                    // Valyu omits legacy `mode` on newer modes such as instant;
                    // start falls back to research_mode / input.body.mode.
                    return Promise.resolve(
                        Response.json(
                            {
                                deepresearch_id: "dr_retry",
                                status: "queued",
                                research_mode: "instant",
                            },
                            { status: 202 },
                        ),
                    );
                }
                assertEquals(
                    String(url),
                    "https://api.valyu.ai/v1/deepresearch/tasks/dr_retry/status",
                );
                if (step === 2) {
                    return Promise.resolve(
                        new Response(
                            JSON.stringify({ error: "rate_limited" }),
                            {
                                status: 429,
                                headers: { "retry-after": "5" },
                            },
                        ),
                    );
                }
                if (step === 3) {
                    return Promise.resolve(
                        Response.json(
                            { error: "temporary outage" },
                            { status: 503 },
                        ),
                    );
                }
                return Promise.resolve(
                    Response.json({
                        deepresearch_id: "dr_retry",
                        status: "completed",
                        research_mode: "instant",
                        output: "Done",
                        cost: 0.05,
                    }),
                );
            },
        }),
    });
    const loaded = await engine.load(unit);
    const retried = await loaded.run({
        body: { query: "Quick summary", mode: "instant" },
    });
    assertEquals(step, 4);
    assertEquals(retried.httpStatus, 200);
    assertEquals(retried.usage, {
        credits: { default: 0.05 },
        evidence: { CREDIT: 50_000_000 },
    });

    // Externally cancelled while running (cost > 0) settles the cancellation fee;
    // cancelled while queued (cost: 0) settles zero usage as provider error.
    for (
        const [cost, expectStatus, expectCredits] of [
            [0.625, 200, { default: 0.625 }],
            [0, 500, {}],
        ] as const
    ) {
        const fixture = await loadFixture(
            `${fixturesDir}synthetic-deepresearch-task-failed.json`,
        );
        const body = fixture.calls[1].res.body as Record<string, Json>;
        body.status = "cancelled";
        body.cost = cost;
        delete body.error;
        delete body.error_code;
        const res = await runEndpoint({
            unit,
            input: { body: { query: "test", mode: "standard" } },
            mode: "replay",
            fixture,
        });
        assertEquals(res.httpStatus, expectStatus);
        assertEquals(res.usage.credits, expectCredits);
    }

    // Unexpected awaiting_input terminates cleanly instead of hanging.
    const hitlFixture = await loadFixture(
        `${fixturesDir}synthetic-deepresearch-task-failed.json`,
    );
    const hitlBody = hitlFixture.calls[1].res.body as Record<string, Json>;
    hitlBody.status = "awaiting_input";
    const hitlRes = await runEndpoint({
        unit,
        input: { body: { query: "test", mode: "standard" } },
        mode: "replay",
        fixture: hitlFixture,
    });
    assertEquals(hitlRes.httpStatus, 409);
    assertEquals(hitlRes.providerHttpStatus, 200);
    assertEquals(hitlRes.isProviderError, true);
    assertEquals(hitlRes.usage, { credits: {}, evidence: {} });
});

Deno.test(`${ID}: lifecycle.stop settles running cancel & already-completed, drops free queued cancel, flags UNRESOLVED on 500`, async () => {
    const unit = await testSealedUnit(ID);

    const runStopCase = async (
        cancelStatus: number,
        statusPayload?: Record<string, Json>,
    ) => {
        const calls: string[] = [];
        const engine = new Engine({
            sleep: () => Promise.resolve(),
            transport: directTransport({
                params: () => Promise.resolve({ apiKey: "test-key" }),
                fetch: (url, init) => {
                    calls.push(`${init?.method} ${String(url)}`);
                    if (String(url).endsWith("/tasks")) {
                        return Promise.resolve(
                            Response.json(
                                {
                                    deepresearch_id: "dr_stop",
                                    status: "queued",
                                    mode: "standard",
                                },
                                { status: 202 },
                            ),
                        );
                    }
                    if (String(url).endsWith("/cancel")) {
                        return Promise.resolve(
                            Response.json(
                                { message: "cancel" },
                                { status: cancelStatus },
                            ),
                        );
                    }
                    return Promise.resolve(
                        Response.json(statusPayload ?? { status: "running" }),
                    );
                },
            }),
        });
        const loaded = await engine.load(unit);
        const input = { body: { query: "test", mode: "standard" } };
        const started = await loaded.start(input);
        if (started.kind !== "RUNNING") {
            throw new Error("expected RUNNING start outcome");
        }
        const stopped = await loaded.stop(input, started.state);
        return { stopped, calls };
    };

    // 1. Running task cancelled -> settles $0.625 base mode charge.
    const paidCancel = await runStopCase(200, {
        deepresearch_id: "dr_stop",
        status: "cancelled",
        mode: "standard",
        cost: 0.625,
    });
    assertEquals(paidCancel.stopped.kind, "COMPLETED");
    if (paidCancel.stopped.kind === "COMPLETED") {
        assertEquals(paidCancel.stopped.usage, {
            credits: { default: 0.625 },
            evidence: { CREDIT: 625_000_000 },
        });
    }

    // 2. Queued task cancelled -> free (STOPPED_UNSETTLED).
    const freeCancel = await runStopCase(200, {
        deepresearch_id: "dr_stop",
        status: "cancelled",
        mode: "standard",
        cost: 0,
    });
    assertEquals(freeCancel.stopped.kind, "STOPPED_UNSETTLED");

    // 3. Task already finished before cancel landed (409) -> settles completed work.
    const alreadyDone = await runStopCase(409, {
        deepresearch_id: "dr_stop",
        status: "completed",
        mode: "standard",
        output: "Finished report",
        cost: 0.96875,
    });
    assertEquals(alreadyDone.stopped.kind, "COMPLETED");
    if (alreadyDone.stopped.kind === "COMPLETED") {
        assertEquals(alreadyDone.stopped.usage, {
            credits: { default: 0.96875 },
            evidence: { CREDIT: 968_750_000 },
        });
    }

    // 4. Cancel endpoint returned 500 -> UNRESOLVED so host reconciles.
    const failedCancel = await runStopCase(500);
    assertEquals(failedCancel.stopped.kind, "UNRESOLVED");
});

Deno.test(`${ID}: pre-run estimates cover all 5 modes, extra URLs, and deliverable pricing`, async () => {
    const unit = await testSealedUnit(ID);

    // All 5 modes + omitted default (standard).
    const modes: [string | undefined, number][] = [
        [undefined, 0.625],
        ["instant", 0.05],
        ["fast", 0.15625],
        ["standard", 0.625],
        ["heavy", 3.125],
        ["max", 15.625],
    ];
    for (const [mode, expected] of modes) {
        const body: Json = mode === undefined
            ? { query: "test" }
            : { query: "test", mode };
        const est = await estimateEndpoint(unit, { body });
        assertAlmostEquals(est.credits.default, expected, 1e-9, String(mode));
        assertEquals(est.evidence, {
            CREDIT: Math.round(expected * 1_000_000_000),
        });
    }

    // Extra URLs beyond 10 ($0.05 each) + deliverables:
    // standard ($0.625) + 2 extra URLs ($0.10) + 1 xlsx ($0.34375)
    // + 1 html ($0.625) + 1 csv (free) + 1 json ($0.09375, 2nd csv/json)
    // + 1 pdf (free) = $1.7875
    const rich = await estimateEndpoint(unit, {
        body: {
            query: "test",
            mode: "standard",
            urls: Array.from(
                { length: 12 },
                (_, i) => `https://example.com/p${i}`,
            ),
            deliverables: [
                "xlsx",
                { type: "html", description: "Interactive report" },
                { type: "csv", description: "Company table" },
                { type: "json", description: "Structured data" },
                { type: "pdf", description: "Formatted brief" },
            ],
        },
    });
    assertAlmostEquals(rich.credits.default, 1.7875, 1e-9);
    assertEquals(rich.evidence, { CREDIT: 1_787_500_000 });

    // Workflow arm estimate.
    const wf = await estimateEndpoint(unit, {
        body: {
            workflow_id: "ib-company-profile",
            workflow_params: { company: "NVIDIA" },
            mode: "heavy",
        },
    });
    assertAlmostEquals(wf.credits.default, 3.125, 1e-9);
});

Deno.test(`${ID}: compiled schema enforces freeform vs workflow exclusivity and rejects unsupported knobs`, async () => {
    const unit = await testSealedUnit(ID);
    const bad: Json[] = [
        {},
        { query: "" },
        { query: "x", mode: "ultra" },
        { query: "x", model: "standard" },
        { input: "deprecated" },
        { query: "x", webhook_url: "https://example.com/hook" },
        { query: "x", hitl: { plan_review: true } },
        {
            query: "x",
            workflow_id: "ib-company-profile",
            workflow_params: { company: "NVDA" },
        },
        { workflow_id: "ib-company-profile" },
        {
            workflow_id: "ib-company-profile",
            workflow_params: { company: "NVDA" },
            research_strategy: "not allowed on workflow",
        },
        { query: "x", urls: Array(51).fill("https://example.com") },
        { query: "x", deliverables: Array(11).fill("csv") },
        { query: "x", previous_reports: ["a", "b", "c", "d"] },
        { query: "x", cover_art: { url: "ftp://example.com/a.png" } },
        { query: "x", unknown_field: true },
    ];
    for (const body of bad) {
        await assertRejects(
            () => runEndpoint({ unit, input: { body }, mode: "replay" }),
            Error,
            "INVALID_INPUT",
            JSON.stringify(body),
        );
    }

    // Passing near-twins for both freeform and workflow arms.
    const good: Json[] = [
        { query: "Analyze GLP-1 Phase 3 trials" },
        {
            query: "Analyze GLP-1 Phase 3 trials",
            mode: "heavy",
            research_strategy: "Focus on Phase 3 trials since 2023",
            report_format: "Executive summary + comparison table",
            search: {
                search_type: "proprietary",
                included_sources: ["medical"],
                reference_date: "2026-07-24",
                historical_cache_strict: "only",
                source_biases: { "nejm.org": 5 },
                category: "clinical_trials",
            },
            tools: {
                code_execution: { enabled: true, max_calls: 5 },
                screenshots: true,
                charts: true,
                x_search: false,
            },
            deliverables: [
                {
                    type: "json",
                    description: "Structured trial comparison",
                    schema: { type: "object", properties: {} },
                },
                {
                    type: "xlsx",
                    description: "Summary workbook",
                    columns: ["trial", "drug"],
                },
            ],
            output_formats: ["markdown", "pdf"],
            share_with: ["analyst@example.com", "@example.org"],
            share_notify: false,
        },
        {
            workflow_id: "ib-company-profile",
            workflow_params: { company: "NVIDIA (NVDA)", include_comps: true },
            workflow_version: 2,
            mode: "standard",
        },
    ];
    for (const body of good) {
        const est = await estimateEndpoint(unit, { body });
        assert(est.credits.default > 0, JSON.stringify(body));
    }
});

Deno.test({
    name: `${ID} live instant mode (gated on VALYU_API_KEY)`,
    ignore: liveSkip("valyu"),
    fn: async () => {
        const unit = await testSealedUnit(ID);
        const result = await runEndpoint({
            unit,
            input: {
                body: {
                    query: "What is Deno 2?",
                    mode: "instant",
                },
            },
            mode: "live",
        });
        assertEquals(result.isProviderError, false);
        const output = result.output as Record<string, Json>;
        assertEquals(output.status, "completed");
        assertEquals("cost" in output, false);
        assertEquals(typeof result.usage.evidence.CREDIT, "number");
    },
});
