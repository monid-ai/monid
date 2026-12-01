import { assert, assertEquals, assertRejects } from "@std/assert";
import type { Json, RunInput } from "@shared/core";
import { EngineError, EngineErrorCode } from "@monid/connector-engine";
import {
    assertInputAccepted,
    liveSkip,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";
import {
    capture,
    fixture,
    HIDDEN,
    RECORDED_ID,
    withLiveSandbox,
} from "../../sandbox_test_support.ts";

const ID = "runcloud#create-sandbox";

Deno.test(`${ID}: a recorded create provisions the owned sandbox, free, pooled fields stripped`, async () => {
    const recorded = await fixture("sandbox-create");
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: { body: { timeoutSeconds: 300, name: "monid-record" } },
        mode: "replay",
        fixture: recorded,
    });
    assertEquals(result.httpStatus, 201);
    assertEquals(result.isProviderError, false);
    // the sandbox's CPU and memory are billed by the resource, never here
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.resources?.provisions, [{
        resource: "runcloud/sandbox",
        externalId: RECORDED_ID,
        data: {
            image: "runcloud/agent-base",
            name: "monid-record",
            createdAt: "2026-11-30T18:06:51.957483011Z",
            milliCpu: 125,
            memMb: 128,
            timeoutSeconds: 300,
        },
    }]);
    const vendor = recorded.calls[0].res.body as Record<string, Json>;
    const out = result.output as Record<string, Json>;
    for (const key of HIDDEN) {
        assert(key in vendor, key);
        assertEquals(out[key], undefined, key);
    }
    assertEquals(out.id, RECORDED_ID);
    assertEquals(out.state, "running");
    assertEquals(out.timeout_seconds, 300);
});

Deno.test(`${ID}: the wire carries a run-stable Idempotency-Key, a 10-minute default and a destroy-at-end lifetime`, async () => {
    const response = (await fixture("sandbox-create")).calls[0].res;
    const { engine, sent } = capture(response.status, response.body);
    const loaded = await engine.load(await testSealedUnit(ID));
    await loaded.start({ body: {} }, { runId: "run-42" });
    assertEquals(sent.length, 1);
    assertEquals(sent[0].method, "POST");
    assertEquals(sent[0].url, "https://api.run.cloud/run-cloud/sandboxes");
    // a retried activity replays the SAME key, so run.cloud answers with
    // the sandbox the first attempt created instead of a second one
    assertEquals(sent[0].headers["Idempotency-Key"], "run-42:create");
    assertEquals(sent[0].body, {
        timeoutSeconds: 600,
        idlePauseSeconds: 0,
        onTimeout: "destroy",
    });
});

Deno.test(`${ID}: a concurrency limit is data, nothing provisioned`, async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: { body: {} },
        mode: "replay",
        fixture: await fixture("synthetic-sandbox-create-limit"),
    });
    assertEquals(result.httpStatus, 429);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.resources, undefined);
});

Deno.test(`${ID}: a 2xx without a sandbox id is an alarm, never 'nothing provisioned'`, async () => {
    const error = await assertRejects(
        async () =>
            await runEndpoint({
                unit: await testSealedUnit(ID),
                input: { body: {} },
                mode: "replay",
                fixture: await fixture("synthetic-sandbox-create-no-id"),
            }),
        EngineError,
    );
    assertEquals(
        (error as EngineError).code,
        EngineErrorCode.PROVISION_CONSTRUCT,
    );
});

Deno.test(`${ID}: the gate refuses an unbounded or over-long life, unknown sizes and the fixed lifetime knobs`, async () => {
    const unit = await testSealedUnit(ID);
    const inputs: RunInput[] = [
        { body: { timeoutSeconds: 0 } },
        { body: { timeoutSeconds: 82_801 } },
        { body: { size: "s-3" } },
        { body: { idlePauseSeconds: 60 } },
        { body: { onTimeout: "park" } },
        { body: { tags: { "a:b": "c" } } },
    ];
    for (const input of inputs) {
        await assertRejects(
            () => runEndpoint({ unit, input, mode: "replay" }),
            Error,
            "INVALID_INPUT",
        );
    }
    // the near-twin: the longest life, the smallest preset, a plain tag
    await assertInputAccepted({
        unit,
        input: {
            body: {
                timeoutSeconds: 82_800,
                size: "s-0.125",
                tags: { a: "b" },
            },
        },
        mode: "replay",
    });
});

Deno.test({
    name: `${ID} live (gated on RUNCLOUD_API_KEY)`,
    ignore: liveSkip("runcloud"),
    fn: async () => {
        await withLiveSandbox((sandboxId, owned) => {
            assert(sandboxId.startsWith("sbx_"));
            assertEquals(owned[0].resource, "runcloud/sandbox");
            assertEquals(
                (owned[0].data as Record<string, Json>).timeoutSeconds,
                300,
            );
            return Promise.resolve();
        });
    },
});
