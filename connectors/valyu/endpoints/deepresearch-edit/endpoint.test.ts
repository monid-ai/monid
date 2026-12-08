import { assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json, RunInput } from "@shared/core";
import { directTransport, Engine } from "@monid/connector-engine";
import {
    estimateEndpoint,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const fixturesDir = fromFileUrl(new URL("../../fixtures/", import.meta.url));
const ID = "valyu#v1/deepresearch/tasks/{id}/edit";

Deno.test(`${ID}: inline 200 applied sends Idempotency-Key and bills FREE`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(
        `${fixturesDir}synthetic-deepresearch-edit-inline.json`,
    );
    const seenKeys: string[] = [];
    const engine = new Engine({
        transport: directTransport({
            params: () => Promise.resolve({ apiKey: "test-key" }),
            fetch: (url, init) => {
                assertEquals(
                    String(url),
                    "https://api.valyu.ai/v1/deepresearch/tasks/dr_synth_01/edit",
                );
                assertEquals(init?.method, "POST");
                const headers = new Headers(init?.headers);
                assertEquals(headers.get("x-api-key"), "test-key");
                const key = headers.get("idempotency-key");
                if (key !== null) seenKeys.push(key);
                return Promise.resolve(
                    Response.json(fixture.calls[0].res.body),
                );
            },
        }),
    });
    const loaded = await engine.load(unit);
    const result = await loaded.run({
        pathParams: { id: "dr_synth_01" },
        body: {
            instruction: "Condense executive summary to 3 bullets.",
            wait_seconds: 15,
            base_version: 1,
        },
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, fixture.calls[0].res.body);
    assertEquals(seenKeys.length, 1);
    assertEquals(seenKeys[0].endsWith(":edit"), true);
});

Deno.test(`${ID}: async 202 polls /edits/{edit_id} to applied; retries transient 503`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(
        `${fixturesDir}synthetic-deepresearch-edit-async.json`,
    );
    const result = await runEndpoint({
        unit,
        input: {
            pathParams: { id: "dr_synth_01" },
            body: {
                instruction: "Tighten executive summary.",
                focus: { section: "Executive Summary", scope: "strict" },
            },
        },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(
        (result.output as Record<string, Json>).status,
        "applied",
    );
    assertEquals((result.output as Record<string, Json>).version, 2);

    // Transient 503 on edit poll retries cleanly.
    let step = 0;
    const engine = new Engine({
        sleep: () => Promise.resolve(),
        transport: directTransport({
            params: () => Promise.resolve({ apiKey: "test-key" }),
            fetch: (url) => {
                step++;
                if (step === 1) {
                    return Promise.resolve(
                        Response.json(
                            {
                                edit_id: "ed_retry",
                                deepresearch_id: "dr_synth_01",
                                status: "running",
                                retry_after_seconds: 2,
                            },
                            { status: 202 },
                        ),
                    );
                }
                assertEquals(
                    String(url),
                    "https://api.valyu.ai/v1/deepresearch/tasks/dr_synth_01/edits/ed_retry",
                );
                if (step === 2) {
                    return Promise.resolve(
                        Response.json({ error: "busy" }, { status: 503 }),
                    );
                }
                return Promise.resolve(
                    Response.json({
                        edit_id: "ed_retry",
                        deepresearch_id: "dr_synth_01",
                        status: "applied",
                        version: 2,
                    }),
                );
            },
        }),
    });
    const loaded = await engine.load(unit);
    const retried = await loaded.run({
        pathParams: { id: "dr_synth_01" },
        body: { instruction: "Tighten summary." },
    });
    assertEquals(step, 3);
    assertEquals(retried.httpStatus, 200);
    assertEquals(retried.usage, { credits: {}, evidence: {} });
});

Deno.test(`${ID}: declined returns structured 200; failed synthesizes 500; HTTP 409/422 are provider errors`, async () => {
    const unit = await testSealedUnit(ID);

    const declined = await loadFixture(
        `${fixturesDir}synthetic-deepresearch-edit-inline.json`,
    );
    const declinedBody = declined.calls[0].res.body as Record<string, Json>;
    declinedBody.status = "declined";
    declinedBody.decline = {
        code: "edit.out_of_evidence",
        message: "Requested fact not in gathered sources",
        suggestion: "Start a new DeepResearch task",
    };
    const decRes = await runEndpoint({
        unit,
        input: {
            pathParams: { id: "dr_synth_01" },
            body: { instruction: "Add uncollected 2027 revenue." },
        },
        mode: "replay",
        fixture: declined,
    });
    assertEquals(decRes.httpStatus, 200);
    assertEquals(decRes.isProviderError, false);
    assertEquals((decRes.output as Record<string, Json>).status, "declined");

    const failed = await loadFixture(
        `${fixturesDir}synthetic-deepresearch-edit-inline.json`,
    );
    const failedBody = failed.calls[0].res.body as Record<string, Json>;
    failedBody.status = "failed";
    failedBody.error = { code: "edit.interrupted", retryable: true };
    const failRes = await runEndpoint({
        unit,
        input: {
            pathParams: { id: "dr_synth_01" },
            body: { instruction: "Fix typo." },
        },
        mode: "replay",
        fixture: failed,
    });
    assertEquals(failRes.httpStatus, 500);
    assertEquals(failRes.providerHttpStatus, 200);
    assertEquals(failRes.isProviderError, true);
    assertEquals(failRes.usage, { credits: {}, evidence: {} });

    for (const status of [409, 422]) {
        const errFixture = await loadFixture(
            `${fixturesDir}synthetic-deepresearch-error.json`,
        );
        errFixture.calls[0].req.method = "POST";
        errFixture.calls[0].req.url =
            "https://api.valyu.ai/v1/deepresearch/tasks/dr_synth_01/edit";
        errFixture.calls[0].res.status = status;
        const errRes = await runEndpoint({
            unit,
            input: {
                pathParams: { id: "dr_synth_01" },
                body: { instruction: "Fix typo." },
            },
            mode: "replay",
            fixture: errFixture,
        });
        assertEquals(errRes.httpStatus, status);
        assertEquals(errRes.isProviderError, true);
        assertEquals(errRes.usage, { credits: {}, evidence: {} });
    }
});

Deno.test(`${ID}: compiled schema guards bounds, targets, and focus`, async () => {
    const unit = await testSealedUnit(ID);
    const bad: RunInput[] = [
        { pathParams: { id: "" }, body: { instruction: "Fix" } },
        { pathParams: { id: "dr_1" }, body: {} },
        { pathParams: { id: "dr_1" }, body: { instruction: "" } },
        {
            pathParams: { id: "dr_1" },
            body: { instruction: "x".repeat(4_001) },
        },
        {
            pathParams: { id: "dr_1" },
            body: { instruction: "Fix", wait_seconds: 21 },
        },
        {
            pathParams: { id: "dr_1" },
            body: { instruction: "Fix", citations: "numeric" },
        },
        {
            pathParams: { id: "dr_1" },
            body: {
                instruction: "Fix",
                target: { kind: "deliverable" },
            },
        },
        {
            pathParams: { id: "dr_1" },
            body: { instruction: "Fix", unknown: true },
        },
    ];
    for (const input of bad) {
        await assertRejects(
            () => runEndpoint({ unit, input, mode: "replay" }),
            Error,
            "INVALID_INPUT",
            JSON.stringify(input),
        );
    }

    // Passing near-twins for report and deliverable targets.
    for (
        const input of [
            {
                pathParams: { id: "dr_1" },
                body: {
                    instruction: "Soften guidance claim.",
                    target: { kind: "report" },
                    focus: {
                        start_char: 100,
                        end_char: 200,
                        text: "Margin expands 250 bps.",
                        section: "Outlook",
                        scope: "strict",
                    },
                    base_version: 1,
                    citations: "compact",
                    wait_seconds: 20,
                },
            },
            {
                pathParams: { id: "dr_1" },
                body: {
                    instruction: "Add YoY growth column.",
                    target: { kind: "deliverable", deliverable_id: "f_01" },
                },
            },
        ] as RunInput[]
    ) {
        assertEquals(await estimateEndpoint(unit, input), {
            credits: {},
            evidence: {},
        });
    }
});
