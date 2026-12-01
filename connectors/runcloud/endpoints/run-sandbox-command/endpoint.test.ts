import { assert, assertEquals, assertRejects } from "@std/assert";
import type { Json, RunInput } from "@shared/core";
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

const ID = "runcloud#run-sandbox-command";
const P = { sandboxId: RECORDED_ID };

Deno.test(`${ID}: a non-zero exit is a normal result, free, and marks a reconcile`, async () => {
    const recorded = await fixture("sandbox-run-command");
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: {
            pathParams: P,
            body: { cmd: ["bash", "-lc", "echo hello; echo oops >&2; exit 3"] },
        },
        mode: "replay",
        fixture: recorded,
        resources: OWNED,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, recorded.calls[0].res.body);
    assertEquals((result.output as Record<string, Json>).exit_code, 3);
    assertEquals(result.resources?.reconciles, [{
        resource: "runcloud/sandbox",
        externalId: RECORDED_ID,
    }]);
});

Deno.test(`${ID}: a command past its timeout answers exit_code -1`, async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: {
            pathParams: P,
            body: { cmd: ["sleep", "5"], timeout_seconds: 1 },
        },
        mode: "replay",
        fixture: await fixture("sandbox-run-command-timeout"),
        resources: OWNED,
    });
    assertEquals(result.isProviderError, false);
    const out = result.output as Record<string, Json>;
    assertEquals(out.exit_code, -1);
    assert(String(out.stderr).includes("guestagent: timeout"));
});

Deno.test(`${ID}: the wire carries the 60 s default timeout`, async () => {
    const response = (await fixture("sandbox-run-command")).calls[0].res;
    const { engine, sent } = capture(response.status, response.body);
    const loaded = await engine.load(await testSealedUnit(ID));
    await loaded.run({ pathParams: P, body: { cmd: ["true"] } });
    assertEquals(sent.length, 1);
    assertEquals(
        sent[0].url,
        "https://api.run.cloud/run-cloud/sandboxes/" + RECORDED_ID + "/exec",
    );
    assertEquals(sent[0].body, { cmd: ["true"], timeout_seconds: 60 });
});

Deno.test(`${ID}: a sandbox that is being destroyed is a 409, zero usage`, async () => {
    const recorded = await fixture("sandbox-run-command-destroyed");
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: { pathParams: P, body: { cmd: ["true"] } },
        mode: "replay",
        fixture: recorded,
        resources: OWNED,
    });
    assertEquals(result.httpStatus, 409);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, recorded.calls[0].res.body);
});

Deno.test(`${ID}: a FOREIGN sandbox is the uniform 404, upstream untouched`, async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: {
            pathParams: { sandboxId: "sbx_FOREIGN" },
            body: { cmd: ["id"] },
        },
        mode: "replay",
        // no fixture: the gate must fire before ANY upstream call
        resources: OWNED,
    });
    assertEquals(result.httpStatus, 404);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.timing.attempts, 0);
});

Deno.test(`${ID}: the gate refuses an empty argv, a timeout past 90 s and unknown fields`, async () => {
    const unit = await testSealedUnit(ID);
    const inputs: RunInput[] = [
        { pathParams: P, body: { cmd: [] } },
        { pathParams: P, body: { cmd: ["true"], timeout_seconds: 91 } },
        { pathParams: P, body: { cmd: ["true"], cwd: "" } },
        { pathParams: P, body: { cmd: "echo hi" } },
        { pathParams: P, body: { cmd: ["true"], shell: true } },
        { pathParams: P, body: { cmd: ["true"], cwd: "tmp" } },
        { pathParams: P, body: { cmd: ["true"], env: { SBX_X: "1" } } },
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
            body: {
                cmd: ["true"],
                timeout_seconds: 90,
                cwd: "/tmp",
                env: { MY_SBX: "1" },
            },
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
                    body: { cmd: ["bash", "-lc", "echo ok; exit 2"] },
                },
                mode: "live",
                resources: owned,
            });
            assertEquals(result.isProviderError, false);
            const out = result.output as Record<string, Json>;
            assertEquals(out.exit_code, 2);
            assertEquals(out.stdout, "ok\n");
            assertEquals(typeof out.stderr, "string");
        });
    },
});
