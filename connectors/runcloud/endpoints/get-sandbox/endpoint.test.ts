import { assert, assertEquals, assertRejects } from "@std/assert";
import type { Json } from "@shared/core";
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
    LIVE_TAG,
    OWNED,
    RECORDED_ID,
    withLiveSandbox,
} from "../../sandbox_test_support.ts";

const ID = "runcloud#get-sandbox";

Deno.test(`${ID}: a recorded read passes the sandbox through without pooled fields, free`, async () => {
    const recorded = await fixture("sandbox-get");
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: { pathParams: { sandboxId: RECORDED_ID } },
        mode: "replay",
        fixture: recorded,
        resources: OWNED,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    const vendor = recorded.calls[0].res.body as Record<string, Json>;
    const expected = Object.fromEntries(
        Object.entries(vendor).filter(([key]) => !HIDDEN.includes(key)),
    );
    assert(Object.keys(vendor).length > Object.keys(expected).length);
    assertEquals(result.output, expected);
});

Deno.test(`${ID}: a sandbox run.cloud no longer knows is its 404, zero usage`, async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: { pathParams: { sandboxId: "sbx_1" } },
        mode: "replay",
        fixture: await fixture("synthetic-sandbox-gone"),
        resources: OWNED,
    });
    assertEquals(result.httpStatus, 404);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test(`${ID}: a FOREIGN sandbox is the uniform 404, upstream untouched`, async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: { pathParams: { sandboxId: "sbx_FOREIGN" } },
        mode: "replay",
        resources: OWNED,
    });
    assertEquals(result.httpStatus, 404);
    assertEquals(result.timing.attempts, 0);
});

Deno.test(`${ID}: the gate refuses an empty id and unknown path params`, async () => {
    const unit = await testSealedUnit(ID);
    for (
        const pathParams of [
            { sandboxId: "" },
            { sandboxId: RECORDED_ID, extra: "x" },
        ] as Record<string, string>[]
    ) {
        await assertRejects(
            () =>
                runEndpoint({
                    unit,
                    input: { pathParams },
                    mode: "replay",
                    resources: OWNED,
                }),
            Error,
            "INVALID_INPUT",
        );
    }
    await assertInputAccepted({
        unit,
        input: { pathParams: { sandboxId: RECORDED_ID } },
        mode: "replay",
        resources: OWNED,
    });
});

Deno.test(`${ID}: run.cloud's internal image key and error text never reach the caller`, async () => {
    const { engine } = capture(200, {
        id: RECORDED_ID,
        state: "failed",
        image_key: "internal-image-key",
        last_error: "internal detail",
        tags: { team: "a" },
    });
    const loaded = await engine.load(await testSealedUnit(ID));
    const result = await loaded.run({ pathParams: { sandboxId: RECORDED_ID } });
    assertEquals(result.output, {
        id: RECORDED_ID,
        state: "failed",
        tags: { team: "a" },
    });
});

Deno.test({
    name: `${ID} live (gated on RUNCLOUD_API_KEY)`,
    ignore: liveSkip("runcloud"),
    fn: async () => {
        await withLiveSandbox(async (sandboxId, owned) => {
            const result = await runEndpoint({
                unit: await testSealedUnit(ID),
                input: { pathParams: { sandboxId } },
                mode: "live",
                resources: owned,
            });
            assertEquals(result.isProviderError, false);
            const out = result.output as Record<string, Json>;
            assertEquals(out.id, sandboxId);
            assertEquals(out.state, "running");
            assertEquals(out.tags, LIVE_TAG);
            for (const key of HIDDEN) assertEquals(out[key], undefined, key);
        });
    },
});
