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

/** run() to its give-up: the wait before the first poll is cancelled, or
 *  the clock is already past runMs. */
const abandoned = async (fixture: string, how: "cancel" | "timeout") => {
    const unit = await testSealedUnit("phron#create-sandbox");
    const url = unit.doc.request.url;
    const replay = replayFetch(
        await loadFixture(`${fixtures}synthetic-${fixture}.json`),
        { "request.url": url, "request.origin": new URL(url).origin },
    );
    const sent: string[] = [];
    let naps = 0;
    let time = 0;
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
        sleep: () =>
            how === "cancel" && naps++ === 0
                ? Promise.reject(new Error("cancelled"))
                : Promise.resolve(),
        // timeout: every reading is a runMs later than the one before
        ...(how === "timeout"
            ? { now: () => new Date(time += unit.doc.timeouts.runMs + 1) }
            : {}),
    });
    const endpoint = await engine.load(unit);
    return { sent, run: () => endpoint.run({ body: { templateId: "tpl-1" } }) };
};

Deno.test("phron#create-sandbox: a cancelled run deletes the Sandbox", async () => {
    const { sent, run } = await abandoned("create-cancelled", "cancel");
    await assertRejects(run, Error, "cancelled");
    assertEquals(sent, ["CreateSandbox", "DeleteSandbox"]);
});

Deno.test("phron#create-sandbox: a cancelled run tries a failing delete three times", async () => {
    const { sent, run } = await abandoned("create-delete-fails", "cancel");
    await assertRejects(run, Error, "cancelled");
    assertEquals(sent, [
        "CreateSandbox",
        "DeleteSandbox",
        "DeleteSandbox",
        "DeleteSandbox",
    ]);
});

Deno.test("phron#create-sandbox: a run out of time fails once the Sandbox is deleted", async () => {
    const { run } = await abandoned("create-cancelled", "timeout");
    const result = await run();
    assertEquals(result.httpStatus, 504);
    assertEquals(result.resources?.provisions ?? [], []);
});

Deno.test("phron#create-sandbox: a run out of time records a Sandbox it cannot delete", async () => {
    const { run } = await abandoned("create-delete-fails", "timeout");
    const result = await run();
    assertEquals(result.httpStatus, 200);
    assertEquals(result.resources?.provisions?.[0].externalId, "sbx-1");
});

/** The CreateSandbox body a run of `body` sends. */
const sentCreate = async (body: Record<string, Json>) => {
    const unit = await testSealedUnit("phron#create-sandbox");
    const url = unit.doc.request.url;
    const replay = replayFetch(
        await loadFixture(`${fixtures}synthetic-create.json`),
        { "request.url": url, "request.origin": new URL(url).origin },
    );
    const bodies: Json[] = [];
    const engine = new Engine({
        transport: directTransport({
            params: () =>
                Promise.resolve({ clientId: "id", clientSecret: "secret" }),
            tokens: () => Promise.resolve("test-token"),
            fetch: (input, init) => {
                bodies.push(JSON.parse(String(init?.body)));
                return replay(input, init);
            },
        }),
        resources: fixtureReader([]),
        scopeKey: "test-scope",
        sleep: () => Promise.resolve(),
    });
    await (await engine.load(unit)).run({ body });
    return bodies[0] as Record<string, Json>;
};

Deno.test("phron#create-sandbox: a Performance Devbox is asked for by cpu", async () => {
    const sent = await sentCreate({
        templateId: "tpl-1",
        cpu: "SANDBOX_CPU_PERFORMANCE",
        vcpus: 24,
        memoryGib: 96,
    });
    assertEquals(sent.cpu, "SANDBOX_CPU_PERFORMANCE");
    assertEquals(sent.size, { vcpus: 24, memoryGib: 96 });
});

Deno.test("phron#create-sandbox: no cpu is sent unless asked for", async () => {
    const sent = await sentCreate({ templateId: "tpl-1" });
    assertEquals("cpu" in sent, false);
});
