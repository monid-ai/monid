import { assertEquals } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json } from "@shared/core";
import { loadFixture, runEndpoint, testSealedUnit } from "@shared/testing";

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
