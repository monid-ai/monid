import { assertEquals, assertRejects } from "@std/assert";
import type { RunInput } from "@shared/core";
import {
    assertInputAccepted,
    liveSkip,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";
import {
    capture,
    fixture,
    OWNED,
    RECORDED_ID,
    withLiveSandbox,
} from "../../sandbox_test_support.ts";

const ID = "runcloud#write-sandbox-file";
const P = { sandboxId: RECORDED_ID };
const HELLO = "aGVsbG8gZnJvbSBtb25pZAo="; // "hello from monid\n"

Deno.test(`${ID}: a recorded write is acknowledged, free, and marks a reconcile`, async () => {
    const recorded = await fixture("sandbox-write-file");
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: {
            pathParams: P,
            body: { path: "/tmp/monid/hello.txt", content: HELLO },
        },
        mode: "replay",
        fixture: recorded,
        resources: OWNED,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, { next_offset: 17 });
    assertEquals(result.resources?.reconciles?.length, 1);
});

Deno.test(`${ID}: the wire carries op write beside the caller's fields`, async () => {
    const { engine, sent } = capture(200, { next_offset: 3 });
    const loaded = await engine.load(await testSealedUnit(ID));
    await loaded.run({
        pathParams: P,
        body: { path: "/tmp/x.sh", content: "YWJj", mode: 493 },
    });
    assertEquals(
        sent[0].url,
        "https://api.run.cloud/run-cloud/sandboxes/" + RECORDED_ID + "/fs",
    );
    assertEquals(sent[0].body, {
        path: "/tmp/x.sh",
        content: "YWJj",
        mode: 493,
        op: "write",
    });
});

Deno.test(`${ID}: a 200 {error} for a permission error settles as a 403, zero usage`, async () => {
    const recorded = await fixture("synthetic-sandbox-write-permission-denied");
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: {
            pathParams: { sandboxId: "sbx_1" },
            body: { path: "/etc/locked", content: "YWJj" },
        },
        mode: "replay",
        fixture: recorded,
        resources: OWNED,
    });
    assertEquals(result.httpStatus, 403);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, recorded.calls[0].res.body);
    assertEquals(result.resources, undefined);
});

Deno.test(`${ID}: the gate refuses non-base64 content, a caller-set op and a bad mode`, async () => {
    const unit = await testSealedUnit(ID);
    const inputs: RunInput[] = [
        { pathParams: P, body: { path: "/tmp/a", content: "not base64!" } },
        {
            pathParams: P,
            body: { path: "/tmp/a", content: "YWJj", op: "read" },
        },
        {
            pathParams: P,
            body: { path: "/tmp/a", content: "YWJj", mode: 4096 },
        },
        { pathParams: P, body: { path: "", content: "YWJj" } },
    ];
    for (const input of inputs) {
        await assertRejects(
            () =>
                runEndpoint({ unit, input, mode: "replay", resources: OWNED }),
            Error,
            "INVALID_INPUT",
        );
    }
    await assertInputAccepted({
        unit,
        input: {
            pathParams: P,
            body: { path: "/tmp/a", content: "YWJj", mode: 4095, offset: 0 },
        },
        mode: "replay",
        resources: OWNED,
    });
});

Deno.test({
    name: `${ID} live (gated on RUNCLOUD_API_KEY)`,
    ignore: liveSkip("runcloud"),
    fn: async () => {
        await withLiveSandbox(async (sandboxId, owned) => {
            const result = await runEndpoint({
                unit: await testSealedUnit(ID),
                input: {
                    pathParams: { sandboxId },
                    body: { path: "/tmp/monid/hello.txt", content: HELLO },
                },
                mode: "live",
                resources: owned,
            });
            assertEquals(result.isProviderError, false);
            assertEquals(result.output, { next_offset: 17 });
        });
    },
});
