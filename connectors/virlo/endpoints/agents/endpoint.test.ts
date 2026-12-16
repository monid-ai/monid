import { assert, assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json, RunInput } from "@shared/core";
import { RunKind, StopKind } from "@shared/core";
import {
    estimateEndpoint,
    loadEndpoint,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

/**
 * The one-time research agent as one job: start creates it, poll waits for
 * `finalized`, then assembles the summary and the top videos. `agent-run`
 * is a live recording; the other chains are shaped from it.
 */

const ID = "virlo#v1/agents";
const FIXTURES = fromFileUrl(new URL("../../fixtures/", import.meta.url));
const RUN_ONLY = {
    credits: { default: 50 },
    evidence: { data_intelligence: 0, run: 1 },
};
const RECORDED: RunInput = {
    body: {
        intent: "Viral high-protein breakfast recipe videos for a fitness " +
            "brand",
        keywords: ["protein breakfast", "high protein breakfast recipe"],
        platforms: ["tiktok"],
    },
};

const replay = async (fixture: string, input: RunInput = RECORDED) =>
    await runEndpoint({
        unit: await testSealedUnit(ID),
        input,
        mode: "replay",
        fixture: await loadFixture(`${FIXTURES}${fixture}.json`),
    });

const rejects = async (input: RunInput) =>
    await assertRejects(
        async () => await estimateEndpoint(await testSealedUnit(ID), input),
        Error,
        "INVALID_INPUT",
        JSON.stringify(input),
    );

const dataOf = (output: Json) =>
    (output as Record<string, Json>).data as Record<string, Json>;

Deno.test(`${ID} run (recorded): polls to finalized, returns agent, summary and videos, bills 50`, async () => {
    const result = await replay("agent-run");
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, RUN_ONLY);
    const data = dataOf(result.output);
    const agent = data.agent as Record<string, Json>;
    assertEquals(agent.finalized, true);
    assertEquals(agent.is_recurring, false);
    assertEquals(
        (data.summary as Record<string, Json>).agent_id,
        agent.id,
    );
    assertEquals((data.videos as Json[]).length, 1);
    assertEquals(data.videos_total, 122);
    assertEquals((result.output as Record<string, Json>).partial, undefined);
});

Deno.test(`${ID} transient lookup: a 503 status read keeps the run alive`, async () => {
    const result = await replay("agent-transient");
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage, RUN_ONLY);
});

Deno.test(`${ID} refused lookup: a 404 after creation never settles at zero, the run stays alive and bills 50`, async () => {
    const result = await replay("agent-lookup-refused");
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, RUN_ONLY);
});

Deno.test(`${ID} failed run: a synthesized 500 with the vendor reason, billing nothing`, async () => {
    const result = await replay("agent-failed");
    assertEquals(result.httpStatus, 500);
    assertEquals(result.providerHttpStatus, 200);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assert(
        JSON.stringify(result.output).includes(
            "No videos matched the keywords",
        ),
        JSON.stringify(result.output),
    );
});

Deno.test(`${ID} rejected at creation: a 402 is zero-billed data, never a job`, async () => {
    const result = await replay("agent-no-credits");
    assertEquals(result.httpStatus, 402);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test(`${ID} estimate: 50 for the run, 150 with Data Intelligence`, async () => {
    const unit = await testSealedUnit(ID);
    assertEquals(await estimateEndpoint(unit, RECORDED), RUN_ONLY);
    assertEquals(
        await estimateEndpoint(unit, {
            body: {
                ...(RECORDED.body as Record<string, Json>),
                data_intelligence_enabled: true,
            },
        }),
        {
            credits: { default: 150 },
            evidence: { data_intelligence: 1, run: 1 },
        },
    );
});

Deno.test(`${ID} inputs: one-time only, nothing recurring or account-wide reaches the wire`, async () => {
    const body = RECORDED.body as Record<string, Json>;
    await rejects({ body: { ...body, is_recurring: true } });
    await rejects({ body: { ...body, is_recurring: false } });
    await rejects({ body: { ...body, cadence: "weekly" } });
    await rejects({ body: { ...body, autopilot: true } });
    await rejects({ body: { ...body, meta_ads_enabled: true } });
    await rejects({ body: { ...body, platforms: ["meta_ads"] } });
    await rejects({ body: { ...body, keywords: [] } });
    await rejects({ body: { keywords: ["x"] } });
    await rejects({ body: { intent: "x" } });
    await rejects({ body, queryParams: { page: 2 } });
});

const startThenStop = async (fixture: string) => {
    const loaded = await loadEndpoint({
        unit: await testSealedUnit(ID),
        input: RECORDED,
        mode: "replay",
        fixture: await loadFixture(`${FIXTURES}${fixture}.json`),
    });
    const run = { runId: `test-${fixture}` };
    const started = await loaded.start(RECORDED, run);
    assert(started.kind === RunKind.RUNNING, "start parks on the agent id");
    return await loaded.stop(RECORDED, started.state, run);
};

Deno.test(`${ID} stop after creation: returns what the agent holds, marked partial, and bills the run`, async () => {
    const stopped = await startThenStop("agent-stop-settled");
    assert(stopped.kind === RunKind.COMPLETED, "stop settles");
    assertEquals(stopped.usage, RUN_ONLY);
    const output = stopped.output as Record<string, Json>;
    assertEquals(output.partial, true);
    assertEquals((dataOf(stopped.output).videos as Json[]).length, 1);
});

Deno.test(`${ID} stop that cannot read the agent: UNRESOLVED, for the host to reconcile`, async () => {
    const stopped = await startThenStop("agent-stop-unresolved");
    assertEquals(stopped.kind, StopKind.UNRESOLVED);
});
