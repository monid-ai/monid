import { assert, assertEquals, assertRejects } from "@std/assert";
import type { Json, OwnedResource, RunInput } from "@shared/core";
import {
    assertInputAccepted,
    liveSkip,
    loadEndpoint,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";
import {
    fixture,
    HIDDEN,
    LIVE_TAG,
    scripted,
    withLiveSandbox,
} from "../../sandbox_test_support.ts";

const ID = "runcloud#create-sandbox";
const TAGS = { "monid-connector-test": "fix-2026-12-01", team: "a" };
const NO_SANDBOXES: OwnedResource[] = [];

/** The fixture's answers, in order, for a scripted transport. */
const answersOf = async (name: string) =>
    (await fixture(name)).calls.map((call) =>
        call.res as {
            status: number;
            body: Json;
        }
    );

/** Run the create against the empty run-tag list, then `name`'s answers. */
const replay = async (name: string, input: RunInput = { body: {} }) => {
    const { engine } = scripted(
        [
            ...await answersOf("synthetic-sandbox-run-tag-empty"),
            ...await answersOf(name),
        ],
        NO_SANDBOXES,
    );
    return await (await engine.load(await testSealedUnit(ID))).run(input);
};

Deno.test(`${ID}: a recorded async create polls to running and provisions the sandbox with its tags, free`, async () => {
    const recorded = await fixture("sandbox-create");
    const { engine, sent } = scripted(
        [
            ...await answersOf("synthetic-sandbox-run-tag-empty"),
            ...await answersOf("sandbox-create"),
        ],
        NO_SANDBOXES,
    );
    const loaded = await engine.load(await testSealedUnit(ID));
    const result = await loaded.run({
        body: { timeoutSeconds: 300, name: "monid-record-2", tags: TAGS },
    });
    // the run-tag list, then the recorded POST and its two reads
    assertEquals(
        sent.map((req) => req.method),
        ["GET", "POST", "GET", "GET"],
    );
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
        [
            ...await answersOf("synthetic-sandbox-run-tag-empty"),
            ...await answersOf("sandbox-create"),
        ],
        NO_SANDBOXES,
    );
    const loaded = await engine.load(await testSealedUnit(ID));
    const tick = await loaded.start({ body: { tags: { team: "a" } } }, {
        runId: "run-42",
    });
    assertEquals(tick.kind, "RUNNING");
    assertEquals(sent.length, 2);
    // first the run tag: has this run already made a sandbox?
    assertEquals(sent[0].method, "GET");
    assertEquals(sent[0].url, "https://api.run.cloud/run-cloud/sandboxes");
    assertEquals(sent[0].query, {
        tag: ["monid.run:run-42"],
        limit: ["10"],
    });
    assertEquals(sent[1].method, "POST");
    assertEquals(sent[1].url, "https://api.run.cloud/run-cloud/sandboxes");
    // a retried activity replays the SAME key, so run.cloud answers with
    // the sandbox the first attempt created instead of a second one
    assertEquals(sent[1].headers["Idempotency-Key"], "run-42:create");
    // a create waits at most 30 minutes for the image and the boot
    assertEquals((await testSealedUnit(ID)).doc.timeouts.runMs, 1_800_000);
    assertEquals(sent[1].body, {
        tags: { team: "a", "monid.run": "run-42" },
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
    const { engine } = scripted(
        [...await answersOf("synthetic-sandbox-run-tag-empty"), "lost"],
        NO_SANDBOXES,
    );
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
        [
            ...await answersOf("synthetic-sandbox-run-tag-empty"),
            ...await answersOf("synthetic-sandbox-create-failed"),
        ],
        NO_SANDBOXES,
    );
    const loaded = await engine.load(await testSealedUnit(ID));
    const result = await loaded.run({ body: {} });
    assertEquals(result.httpStatus, 502);
    assertEquals(result.isProviderError, true);
    assertEquals(result.resources, undefined);
    assertEquals(sent.map((req) => req.method), [
        "GET",
        "POST",
        "GET",
        "DELETE",
    ]);
    // run.cloud's internal error text stays home
    assert(!JSON.stringify(result.output).includes("internal detail"));
});

Deno.test(`${ID}: a poll read of 404 is never trusted alone: the sandbox is destroyed before the run settles`, async () => {
    const accepted = (await answersOf("synthetic-sandbox-create-failed"))[0];
    const running = (await answersOf("synthetic-sandbox-poll-flaky"))[1];
    const { engine, sent } = scripted(
        [
            ...await answersOf("synthetic-sandbox-run-tag-empty"),
            accepted,
            { status: 404, body: { error: "Not found" } },
            { status: 500, body: { error: "internal" } },
            running,
        ],
        NO_SANDBOXES,
    );
    const result = await (await engine.load(await testSealedUnit(ID))).run({
        body: {},
    });
    // the destroy that did not confirm kept the run polling; the sandbox
    // then read running and was provisioned, never left unowned
    assertEquals(sent.map((req) => req.method), [
        "GET",
        "POST",
        "GET",
        "DELETE",
        "GET",
    ]);
    assertEquals(result.httpStatus, 201);
    const gone = scripted(
        [
            ...await answersOf("synthetic-sandbox-run-tag-empty"),
            accepted,
            { status: 404, body: { error: "Not found" } },
            { status: 404, body: { error: "Not found" } },
        ],
        NO_SANDBOXES,
    );
    const failed = await (await gone.engine.load(await testSealedUnit(ID)))
        .run({ body: {} });
    assertEquals(failed.httpStatus, 502);
    assertEquals(failed.resources, undefined);
    assertEquals(gone.sent.at(-1)?.method, "DELETE");
});

Deno.test(`${ID}: a replayed key whose sandbox has ended is not owned again`, async () => {
    const { engine, sent } = scripted(
        [
            ...await answersOf("synthetic-sandbox-run-tag-empty"),
            ...await answersOf("synthetic-sandbox-create-replay-ended"),
        ],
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
            ...await answersOf("synthetic-sandbox-run-tag-empty"),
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
            ...await answersOf("synthetic-sandbox-run-tag-empty"),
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
    const emptyList = await answersOf("synthetic-sandbox-run-tag-empty");
    const fullRun = scripted([...emptyList], ten);
    const full = await (await fullRun.engine.load(unit)).run({ body: {} });
    assertEquals(full.httpStatus, 429);
    // only the run-tag list went out: no create
    assertEquals(fullRun.sent.map((req) => req.method), ["GET"]);
    // 2 x 8 vCPU held: one more vCPU is over 16
    const big = [row(1, 8_000), row(2, 8_000)];
    const cpuRun = scripted([...emptyList], big);
    const cpu = await (await cpuRun.engine.load(unit)).run({
        body: { size: "s-1" },
    });
    assertEquals(cpu.httpStatus, 429);
    assertEquals(cpuRun.sent.map((req) => req.method), ["GET"]);
    // the near-twin: nine held, one more of the smallest size goes through
    const { engine, sent } = scripted(
        [...emptyList, ...await answersOf("sandbox-create")],
        ten.slice(1),
    );
    const loaded = await engine.load(unit);
    const started = await loaded.start({ body: {} }, { runId: "r" });
    assertEquals(started.kind, "RUNNING");
    assertEquals(sent.length, 2);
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
        [
            ...await answersOf("synthetic-sandbox-run-tag-empty"),
            ...await answersOf("sandbox-create"),
        ],
        NO_SANDBOXES,
    );
    const loaded = await engine.load(await testSealedUnit(ID));
    delete tags.k32;
    assertEquals(
        (await loaded.start({ body: { tags } }, { runId: "r" })).kind,
        "RUNNING",
    );
    assertEquals(sent.length, 2);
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
        { body: { tags: { "monid.run": "x" } } },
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
                tags: { newlyish: "b", monidish: "c" },
                env: { SBX: "x", MY_SBX_VAR: "y" },
            },
        },
        mode: "replay",
    });
});

Deno.test(`${ID}: a retry finds its earlier sandbox by the run tag and continues, even with the workspace full`, async () => {
    const ten: OwnedResource[] = Array.from({ length: 10 }, (_, n) => ({
        resource: "runcloud/sandbox",
        externalId: "sbx_full_" + n,
        data: { milliCpu: 125 },
    }));
    const running = (await answersOf("synthetic-sandbox-poll-flaky"))[1];
    const { engine, sent } = scripted(
        [...await answersOf("synthetic-sandbox-run-tag-found"), running],
        ten,
    );
    const result = await (await engine.load(await testSealedUnit(ID))).run({
        body: {},
    });
    // no bound, no second create: the earlier attempt's sandbox is owned
    assertEquals(sent.map((req) => req.method), ["GET", "GET"]);
    assertEquals(result.httpStatus, 201);
    assertEquals(result.resources?.provisions?.[0].externalId, "sbx_1");
    // a list that cannot be read decides nothing: the attempt fails
    const unreadable = scripted([{ status: 502, body: { error: "bad" } }], ten);
    await assertRejects(
        async () =>
            await (await unreadable.engine.load(await testSealedUnit(ID))).run({
                body: {},
            }),
        Error,
        "cannot tell",
    );
    assertEquals(unreadable.sent.length, 1);
});

Deno.test(`${ID}: the run tag never reaches the caller or the stored record`, async () => {
    const running = (await answersOf("synthetic-sandbox-poll-flaky"))[1] as {
        status: number;
        body: Record<string, Json>;
    };
    const tagged = {
        status: running.status,
        body: { ...running.body, tags: { team: "a", "monid.run": "r" } },
    };
    const { engine } = scripted(
        [...await answersOf("synthetic-sandbox-run-tag-found"), tagged],
        NO_SANDBOXES,
    );
    const result = await (await engine.load(await testSealedUnit(ID))).run({
        body: {},
    });
    assertEquals((result.output as Record<string, Json>).tags, { team: "a" });
    assertEquals(
        (result.resources?.provisions?.[0].data as Record<string, Json>)
            .tags,
        { team: "a" },
    );
});

Deno.test(`${ID}: a stop with no sandbox id destroys what the run tag finds, and never creates`, async () => {
    const unit = await testSealedUnit(ID);
    const found = await answersOf("synthetic-sandbox-run-tag-found");
    const destroyed = (await answersOf("synthetic-sandbox-stop-pending"))[0];
    const run = { runId: "run-1" };
    const noId = await (await scripted([
        ...await answersOf("synthetic-sandbox-run-tag-empty"),
        ...await answersOf("sandbox-create"),
    ], NO_SANDBOXES).engine.load(unit)).start({ body: {} }, run);
    assert(noId.kind === "RUNNING");
    const { externalRunId: _, ...bare } = noId.state;
    const cleaned = scripted([...found, destroyed], NO_SANDBOXES);
    const stopped = await (await cleaned.engine.load(unit)).stop(
        { body: {} },
        bare,
        run,
    );
    assertEquals(stopped.kind, "COMPLETED");
    assertEquals(cleaned.sent.map((req) => req.method), ["GET", "DELETE"]);
    assertEquals(
        cleaned.sent[1].url,
        "https://api.run.cloud/run-cloud/sandboxes/sbx_1",
    );
    // nothing tagged: nothing to do; a failed list is UNRESOLVED
    const empty = scripted(
        await answersOf("synthetic-sandbox-run-tag-empty"),
        NO_SANDBOXES,
    );
    assertEquals(
        (await (await empty.engine.load(unit)).stop({ body: {} }, bare, run))
            .kind,
        "STOPPED_UNSETTLED",
    );
    const lost = scripted(["lost"], NO_SANDBOXES);
    assertEquals(
        (await (await lost.engine.load(unit)).stop({ body: {} }, bare, run))
            .kind,
        "UNRESOLVED",
    );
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

Deno.test({
    name:
        `${ID} live: a retry with the same run id continues with the first sandbox, and a stop without an id destroys it (gated on RUNCLOUD_API_KEY)`,
    ignore: liveSkip("runcloud"),
    fn: async () => {
        const input = { body: { timeoutSeconds: 300, tags: LIVE_TAG } };
        const loaded = await loadEndpoint({
            unit: await testSealedUnit(ID),
            input,
            mode: "live",
        });
        const run = { runId: "monid-live-" + crypto.randomUUID() };
        const first = await loaded.start(input, run);
        assert(first.kind === "RUNNING", JSON.stringify(first));
        try {
            const retry = await loaded.start(input, run);
            assert(retry.kind === "RUNNING");
            assertEquals(retry.state.externalRunId, first.state.externalRunId);
        } finally {
            const { externalRunId: _, ...bare } = first.state;
            const stopped = await loaded.stop(input, bare, run);
            assertEquals(stopped.kind, "COMPLETED", JSON.stringify(stopped));
        }
    },
});
