import { assert, assertEquals, assertRejects } from "@std/assert";
import type { Json, OwnedResource, RunInput } from "@shared/core";
import {
    assertInputAccepted,
    liveSkip,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";
import {
    fixture,
    HIDDEN,
    scripted,
    withLiveSandbox,
} from "../../sandbox_test_support.ts";

const ID = "runcloud#create-sandbox";
const TAGS = { "monid-connector-test": "fix-2026-12-01", team: "a" };
const NO_SANDBOXES: OwnedResource[] = [];

const replay = async (name: string, input: RunInput = { body: {} }) =>
    await runEndpoint({
        unit: await testSealedUnit(ID),
        input,
        mode: "replay",
        fixture: await fixture(name),
    });

/** The fixture's answers, in order, for a scripted transport. */
const answersOf = async (name: string) =>
    (await fixture(name)).calls.map((call) =>
        call.res as {
            status: number;
            body: Json;
        }
    );

Deno.test(`${ID}: a recorded async create polls to running and provisions the sandbox with its tags, free`, async () => {
    const recorded = await fixture("sandbox-create");
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: {
            body: { timeoutSeconds: 300, name: "monid-record-2", tags: TAGS },
        },
        mode: "replay",
        fixture: recorded,
    });
    assertEquals(result.httpStatus, 201);
    assertEquals(result.isProviderError, false);
    // the sandbox's CPU and memory are billed by the resource, never here
    assertEquals(result.usage, { credits: {}, evidence: {} });
    const running = recorded.calls[2].res.body as Record<string, Json>;
    assertEquals(result.resources?.provisions, [{
        resource: "runcloud/sandbox",
        externalId: String(running.id),
        data: {
            image: "runcloud/agent-base",
            name: "monid-record-2",
            createdAt: String(running.created_at),
            milliCpu: 125,
            memMb: 128,
            timeoutSeconds: 300,
            tags: TAGS,
        },
    }]);
    const out = result.output as Record<string, Json>;
    for (const key of HIDDEN) {
        assert(key in running, key);
        assertEquals(out[key], undefined, key);
    }
    assertEquals(out.state, "running");
    assertEquals(out.tags, TAGS);
});

Deno.test(`${ID}: the wire carries a run-stable Idempotency-Key, wait false, a 10-minute default and a destroy-at-end lifetime`, async () => {
    const { engine, sent } = scripted(
        await answersOf("sandbox-create"),
        NO_SANDBOXES,
    );
    const loaded = await engine.load(await testSealedUnit(ID));
    const tick = await loaded.start({ body: {} }, { runId: "run-42" });
    assertEquals(tick.kind, "RUNNING");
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
        wait: false,
    });
});

Deno.test(`${ID}: an uncertain answer fails the attempt for a retry under the same key, never settles beside a sandbox`, async () => {
    for (
        const name of [
            "synthetic-sandbox-create-edge-timeout",
            "synthetic-sandbox-create-in-progress",
            "synthetic-sandbox-create-no-id",
        ]
    ) {
        await assertRejects(
            () => replay(name),
            Error,
            "the sandbox may exist",
            name,
        );
    }
    // a create lost in transit fails the same way
    const { engine } = scripted(["lost"], NO_SANDBOXES);
    const loaded = await engine.load(await testSealedUnit(ID));
    await assertRejects(() => loaded.run({ body: {} }));
});

Deno.test(`${ID}: a refusal is data: nothing provisioned, and the account's own limits never reach the caller`, async () => {
    const capacity = await replay("synthetic-sandbox-create-no-capacity");
    assertEquals(capacity.httpStatus, 409);
    assertEquals(capacity.isProviderError, true);
    assertEquals(capacity.usage, { credits: {}, evidence: {} });
    assertEquals(capacity.resources, undefined);
    assertEquals(capacity.output, {
        error: "no capacity for this sandbox right now",
        code: "sandbox_capacity_unavailable",
    });
    const limit = await replay("synthetic-sandbox-create-limit");
    assertEquals(limit.httpStatus, 429);
    assertEquals(limit.resources, undefined);
    assertEquals((limit.output as Record<string, Json>).limits, undefined);
    assertEquals(
        (limit.output as Record<string, Json>).code,
        "capacity_unavailable",
    );
    assert(!JSON.stringify(limit.output).includes("100"));
});

Deno.test(`${ID}: a sandbox that fails instead of running is destroyed and never provisioned`, async () => {
    const { engine, sent } = scripted(
        await answersOf("synthetic-sandbox-create-failed"),
        NO_SANDBOXES,
    );
    const loaded = await engine.load(await testSealedUnit(ID));
    const result = await loaded.run({ body: {} });
    assertEquals(result.httpStatus, 502);
    assertEquals(result.isProviderError, true);
    assertEquals(result.resources, undefined);
    assertEquals(sent.map((req) => req.method), ["POST", "GET", "DELETE"]);
    // run.cloud's internal error text stays home
    assert(!JSON.stringify(result.output).includes("internal detail"));
});

Deno.test(`${ID}: a replayed key whose sandbox has ended is not owned again`, async () => {
    const { engine, sent } = scripted(
        await answersOf("synthetic-sandbox-create-replay-ended"),
        NO_SANDBOXES,
    );
    const loaded = await engine.load(await testSealedUnit(ID));
    const result = await loaded.run({ body: {} });
    assertEquals(result.httpStatus, 502);
    assertEquals(result.resources, undefined);
    assertEquals(sent.at(-1)?.method, "DELETE");
});

Deno.test(`${ID}: a flaky or lost poll read decides nothing; the next read provisions`, async () => {
    const accepted = (await answersOf("synthetic-sandbox-create-failed"))[0];
    const { engine } = scripted(
        [
            accepted,
            "lost",
            ...await answersOf("synthetic-sandbox-poll-flaky"),
        ],
        NO_SANDBOXES,
    );
    const loaded = await engine.load(await testSealedUnit(ID));
    const input = { body: {} };
    const tick = await loaded.start(input, { runId: "r" });
    assert(tick.kind === "RUNNING");
    const state = tick.state;
    assertEquals(state.externalRunId, "sbx_1");
    const lost = await loaded.poll(input, state, { runId: "r" });
    assertEquals(lost.kind, "RUNNING");
    const flaky = await loaded.poll(input, state, { runId: "r" });
    assertEquals(flaky.kind, "RUNNING");
    const done = await loaded.poll(input, state, { runId: "r" });
    assertEquals(done.kind, "COMPLETED");
    if (done.kind !== "COMPLETED") return;
    assertEquals(done.httpStatus, 201);
    assertEquals(done.resources?.provisions?.[0].externalId, "sbx_1");
    // the internal image key never reaches the caller
    assertEquals((done.output as Record<string, Json>).image_key, undefined);
});

Deno.test(`${ID}: out of time, stop destroys the pending sandbox; an unconfirmed destroy is UNRESOLVED`, async () => {
    const accepted = (await answersOf("synthetic-sandbox-create-failed"))[0];
    const { engine } = scripted(
        [
            accepted,
            ...await answersOf("synthetic-sandbox-stop-pending"),
            "lost",
        ],
        NO_SANDBOXES,
    );
    const loaded = await engine.load(await testSealedUnit(ID));
    const tick = await loaded.start({ body: {} }, { runId: "r" });
    assert(tick.kind === "RUNNING");
    const state = tick.state;
    const stopped = await loaded.stop({ body: {} }, state, { runId: "r" });
    assertEquals(stopped.kind, "COMPLETED");
    if (stopped.kind === "COMPLETED") {
        assertEquals(stopped.httpStatus, 504);
        assertEquals(stopped.resources, undefined);
    }
    const refused = await loaded.stop({ body: {} }, state, { runId: "r" });
    assertEquals(refused.kind, "UNRESOLVED");
    const lost = await loaded.stop({ body: {} }, state, { runId: "r" });
    assertEquals(lost.kind, "UNRESOLVED");
});

Deno.test(`${ID}: each workspace holds at most 10 sandboxes and 16 vCPUs, checked before the wire`, async () => {
    const row = (n: number, milliCpu: number): OwnedResource => ({
        resource: "runcloud/sandbox",
        externalId: "sbx_" + n,
        data: { milliCpu },
    });
    const unit = await testSealedUnit(ID);
    const ten = Array.from({ length: 10 }, (_, n) => row(n, 125));
    const full = await runEndpoint({
        unit,
        input: { body: {} },
        mode: "replay",
        resources: ten,
    });
    assertEquals(full.httpStatus, 429);
    assertEquals(full.timing.attempts, 0);
    // 2 x 8 vCPU held: one more vCPU is over 16
    const big = [row(1, 8_000), row(2, 8_000)];
    const cpu = await runEndpoint({
        unit,
        input: { body: { size: "s-1" } },
        mode: "replay",
        resources: big,
    });
    assertEquals(cpu.httpStatus, 429);
    assertEquals(cpu.timing.attempts, 0);
    // the near-twin: nine held, one more of the smallest size goes through
    const { engine, sent } = scripted(
        await answersOf("sandbox-create"),
        ten.slice(1),
    );
    const loaded = await engine.load(unit);
    const started = await loaded.start({ body: {} }, { runId: "r" });
    assertEquals(started.kind, "RUNNING");
    assertEquals(sent.length, 1);
});

Deno.test(`${ID}: more than 32 tags is refused before the wire`, async () => {
    const tags = Object.fromEntries(
        Array.from({ length: 33 }, (_, n) => ["k" + n, "v"]),
    );
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: { body: { tags } },
        mode: "replay",
    });
    assertEquals(result.httpStatus, 400);
    assertEquals(result.timing.attempts, 0);
    const { engine, sent } = scripted(
        await answersOf("sandbox-create"),
        NO_SANDBOXES,
    );
    const loaded = await engine.load(await testSealedUnit(ID));
    delete tags.k32;
    assertEquals(
        (await loaded.start({ body: { tags } }, { runId: "r" })).kind,
        "RUNNING",
    );
    assertEquals(sent.length, 1);
});

Deno.test(`${ID}: the gate refuses an unbounded or over-long life, unknown sizes, the fixed knobs, reserved tag keys and SBX_ env names`, async () => {
    const unit = await testSealedUnit(ID);
    const inputs: RunInput[] = [
        { body: { timeoutSeconds: 0 } },
        { body: { timeoutSeconds: 82_801 } },
        { body: { size: "s-3" } },
        { body: { idlePauseSeconds: 60 } },
        { body: { onTimeout: "park" } },
        { body: { wait: true } },
        { body: { tags: { "a:b": "c" } } },
        { body: { tags: { "newly.sim": "x" } } },
        { body: { env: { SBX_TOKEN: "x" } } },
    ];
    for (const input of inputs) {
        await assertRejects(
            () => runEndpoint({ unit, input, mode: "replay" }),
            Error,
            "INVALID_INPUT",
            JSON.stringify(input),
        );
    }
    // the near-twin: the longest life, the smallest preset, plain names
    await assertInputAccepted({
        unit,
        input: {
            body: {
                timeoutSeconds: 82_800,
                size: "s-0.125",
                tags: { newlyish: "b" },
                env: { SBX: "x", MY_SBX_VAR: "y" },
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
            const data = owned[0].data as Record<string, Json>;
            assertEquals(data.timeoutSeconds, 300);
            // the stored record keeps the tags
            assertEquals(
                (data.tags as Record<string, Json>)["monid-connector-test"],
                "live",
            );
            return Promise.resolve();
        });
    },
});
