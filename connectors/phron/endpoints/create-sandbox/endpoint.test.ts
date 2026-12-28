import { assert, assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json } from "@shared/core";
import {
    assertInputAccepted,
    fixtureReader,
    liveSkip,
    loadEndpoint,
    loadFixture,
    replayFetch,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";
import { directTransport, Engine } from "@monid/connector-engine";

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

const giveUp = async (fixture: string) => {
    const input = { body: { templateId: "tpl-1" } };
    const endpoint = await loadEndpoint({
        unit: await testSealedUnit("phron#create-sandbox"),
        input,
        mode: "replay",
        fixture: await loadFixture(`${fixtures}synthetic-${fixture}.json`),
    });
    const started = await endpoint.start(input);
    assert(started.kind === "RUNNING");
    const stopped = await endpoint.stop(input, started.state);
    assert(stopped.kind === "COMPLETED");
    return stopped;
};

Deno.test("phron#create-sandbox: given up on, the Sandbox is deleted", async () => {
    const stopped = await giveUp("create-cancelled");
    assertEquals(stopped.httpStatus, 504);
    assertEquals(stopped.resources?.provisions ?? [], []);
    assertEquals(stopped.usage, { credits: {}, evidence: {} });
});

Deno.test("phron#create-sandbox: a Sandbox that cannot be deleted is recorded", async () => {
    const stopped = await giveUp("create-delete-fails");
    assertEquals(stopped.httpStatus, 200);
    assertEquals(stopped.resources?.provisions?.[0].externalId, "sbx-1");
});

Deno.test("phron#create-sandbox: a cancelled run deletes the Sandbox", async () => {
    const unit = await testSealedUnit("phron#create-sandbox");
    const url = unit.doc.request.url;
    const replay = replayFetch(
        await loadFixture(`${fixtures}synthetic-create-cancelled.json`),
        { "request.url": url, "request.origin": new URL(url).origin },
    );
    const sent: string[] = [];
    const engine = new Engine({
        transport: directTransport({
            params: () =>
                Promise.resolve({ clientId: "id", clientSecret: "secret" }),
            tokens: () => Promise.resolve("test-token"),
            fetch: (input, init) => {
                sent.push(String(input).split("/").pop()!);
                return replay(input, init);
            },
        }),
        resources: fixtureReader([]),
        scopeKey: "test-scope",
        // the wait before the first poll is cut short, as a cancel does
        sleep: () => Promise.reject(new Error("cancelled")),
    });
    const endpoint = await engine.load(unit);
    await assertRejects(
        () => endpoint.run({ body: { templateId: "tpl-1" } }),
        Error,
        "cancelled",
    );
    assertEquals(sent, ["CreateSandbox", "DeleteSandbox"]);
});
