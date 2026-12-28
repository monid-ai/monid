import { assert, assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json } from "@shared/core";
import {
    assertInputAccepted,
    liveSkip,
    loadEndpoint,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const fixtures = fromFileUrl(new URL("../../fixtures/", import.meta.url));

const run = async (fixture: string, body: Record<string, Json>) =>
    await runEndpoint({
        unit: await testSealedUnit("phron#create-sandbox"),
        input: { body },
        mode: "replay",
        fixture: await loadFixture(`${fixtures}synthetic-${fixture}.json`),
    });

Deno.test("phron#create-sandbox: waits for RUNNING and records the resource", async () => {
    const result = await run("create", {
        templateId: "tpl-1",
        name: "demo",
        location: "fsn1",
        vcpus: 2,
        memoryGib: 4,
        idleTimeoutSeconds: 600,
    });
    assertEquals(result.httpStatus, 200);
    const sandbox = (result.output as { sandbox: { state: string } }).sandbox;
    assertEquals(sandbox.state, "SANDBOX_STATE_RUNNING");
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.resources?.provisions?.[0].externalId, "sbx-1");
    assertEquals(result.resources?.provisions?.[0].data, {
        name: "demo",
        location: "fsn1",
        vcpus: 2,
        memoryGib: 4,
    });
});

Deno.test("phron#create-sandbox: a refusal is data and records nothing", async () => {
    const result = await run("create-refused", { templateId: "tpl-1" });
    assertEquals(result.httpStatus, 429);
    assertEquals(result.isProviderError, true);
    assertEquals(result.resources?.provisions ?? [], []);
});

Deno.test("phron#create-sandbox: a failed read still records the Sandbox", async () => {
    const result = await run("create-read-fails", { templateId: "tpl-1" });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.resources?.provisions?.[0].externalId, "sbx-1");
});

Deno.test("phron#create-sandbox: a refusal is data and costs nothing", async () => {
    const fixtures = fromFileUrl(new URL("../../fixtures/", import.meta.url));
    const result = await runEndpoint({
        unit: await testSealedUnit("phron#create-sandbox"),
        input: { body: { templateId: "tpl-1" } },
        mode: "replay",
        fixture: await loadFixture(`${fixtures}synthetic-refused.json`),
    });
    assertEquals(result.httpStatus, 429);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test("phron#create-sandbox: the schema gate", async () => {
    const unit = await testSealedUnit("phron#create-sandbox");
    await assertRejects(
        () =>
            runEndpoint({
                unit,
                input: { body: { templateId: "tpl-1", lifetimeSeconds: 59 } },
                mode: "replay",
            }),
        Error,
        "INVALID_INPUT",
    );
    await assertInputAccepted({
        unit,
        input: { body: { templateId: "tpl-1", lifetimeSeconds: 60 } },
        mode: "replay",
    });
});

Deno.test({
    name: "phron#create-sandbox live (spends nothing)",
    ignore: liveSkip("phron", ["clientId", "clientSecret"]),
    fn: async () => {
        const result = await runEndpoint({
            unit: await testSealedUnit("phron#create-sandbox"),
            input: {
                body: { templateId: "00000000-0000-0000-0000-000000000000" },
            },
            mode: "live",
        });
        assertEquals(result.isProviderError, true);
        assertEquals(result.usage, { credits: {}, evidence: {} });
    },
});

Deno.test("phron#create-sandbox: out of time, it keeps and records the Sandbox", async () => {
    const endpoint = await loadEndpoint({
        unit: await testSealedUnit("phron#create-sandbox"),
        input: { body: { templateId: "tpl-1" } },
        mode: "replay",
        fixture: await loadFixture(`${fixtures}synthetic-create.json`),
    });
    const input = { body: { templateId: "tpl-1" } };
    const started = await endpoint.start(input);
    assert(started.kind === "RUNNING");
    const stopped = await endpoint.stop(input, started.state);
    assert(stopped.kind === "COMPLETED");
    assertEquals(stopped.httpStatus, 200);
    assertEquals(stopped.resources?.provisions?.[0].externalId, "sbx-1");
});
