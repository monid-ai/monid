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
    type Answer,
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

const LIST_EMPTY = async () =>
    (await answersOf("synthetic-sandbox-run-tag-empty"))[0];
const LIST_FOUND = async () =>
    (await answersOf("synthetic-sandbox-run-tag-found"))[0];
const sandbox = (state: string): Answer => ({
    status: 200,
    body: { id: "sbx_1", state, tags: {} },
});
const ACCEPTED: Answer = {
    status: 202,
    body: { id: "sbx_1", state: "pending" },
};

/** Load the create on a scripted transport. */
const load = async (answers: Answer[], owned = NO_SANDBOXES) => {
    const { engine, sent } = scripted(answers, owned);
    return { loaded: await engine.load(await testSealedUnit(ID)), sent };
};
const methods = (sent: { method: string }[]) => sent.map((req) => req.method);
const RUN = { runId: "run-1" };

Deno.test(`${ID}: a recorded async create polls to running and provisions the sandbox with its tags, free`, async () => {
    const recorded = await fixture("sandbox-create");
    const { loaded, sent } = await load([
        await LIST_EMPTY(),
        ...await answersOf("sandbox-create"),
    ]);
    const result = await loaded.run({
        body: { timeoutSeconds: 300, name: "monid-record-2", tags: TAGS },
    });
    // the run-tag list, then the recorded POST and its two reads
    assertEquals(methods(sent), ["GET", "POST", "GET", "GET"]);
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

Deno.test(`${ID}: the wire carries the run tag, a run-stable Idempotency-Key, wait false, a 10-minute default and a destroy-at-end lifetime`, async () => {
    const { loaded, sent } = await load([await LIST_EMPTY(), ACCEPTED]);
    const tick = await loaded.start({ body: { tags: { team: "a" } } }, {
        runId: "run-42",
    });
    assertEquals(tick.kind, "RUNNING");
    // first the run tag: has this run already made a sandbox?
    assertEquals(sent[0].method, "GET");
    assertEquals(sent[0].url, "https://api.run.cloud/run-cloud/sandboxes");
    assertEquals(sent[0].query, {
        tag: ["monid.run:run-42"],
        limit: ["10"],
    });
    assertEquals(sent[1].method, "POST");
    // a retried activity replays the SAME key, so run.cloud answers with
    // the sandbox the first attempt created instead of a second one
    assertEquals(sent[1].headers["Idempotency-Key"], "run-42:create");
    assertEquals(sent[1].body, {
        tags: { team: "a", "monid.run": "run-42" },
        timeoutSeconds: 600,
        idlePauseSeconds: 0,
        onTimeout: "destroy",
        wait: false,
    });
    // a create waits at most 30 minutes for the image and the boot
    assertEquals((await testSealedUnit(ID)).doc.timeouts.runMs, 1_800_000);
});

Deno.test(`${ID}: an uncertain answer (5xx, 524, in progress, no id, 401, 403, rate-limit 429, lost) fails the attempt, never settles`, async () => {
    const answers: Answer[] = [
        ...await answersOf("synthetic-sandbox-create-edge-timeout"),
        ...await answersOf("synthetic-sandbox-create-in-progress"),
        ...await answersOf("synthetic-sandbox-create-no-id"),
        { status: 401, body: { error: "Unauthorized" } },
        { status: 403, body: { error: "Forbidden" } },
        { status: 429, body: { error: "rate limited" } },
        { status: 503, body: { error: "unavailable" } },
    ];
    for (const answer of answers) {
        const { loaded } = await load([await LIST_EMPTY(), answer]);
        await assertRejects(
            () => loaded.start({ body: {} }, RUN),
            Error,
            "the sandbox may exist",
            JSON.stringify(answer),
        );
    }
    const { loaded } = await load([await LIST_EMPTY(), "lost"]);
    await assertRejects(() => loaded.start({ body: {} }, RUN));
});

Deno.test(`${ID}: a run-tag list that is not a 2xx with an items array decides nothing`, async () => {
    for (
        const answer of [
            { status: 200, body: "" },
            { status: 200, body: "<html>oops" },
            { status: 200, body: {} },
            { status: 200, body: { items: {} } },
            { status: 503, body: { error: "unavailable" } },
        ] as Answer[]
    ) {
        const { loaded, sent } = await load([answer]);
        await assertRejects(
            () => loaded.start({ body: {} }, RUN),
            Error,
            "cannot tell whether this run made a sandbox",
            JSON.stringify(answer),
        );
        // no create went out
        assertEquals(methods(sent), ["GET"]);
    }
});

Deno.test(`${ID}: a refusal settles only after a second list finds nothing of this run, and the account's limits never reach the caller`, async () => {
    const capacity = await load([
        await LIST_EMPTY(),
        ...await answersOf("synthetic-sandbox-create-no-capacity"),
        await LIST_EMPTY(),
    ]);
    const refused = await capacity.loaded.run({ body: {} });
    assertEquals(methods(capacity.sent), ["GET", "POST", "GET"]);
    // a full fleet: run.cloud's message names hosts and their health
    assertEquals(refused.httpStatus, 503);
    assertEquals(refused.isProviderError, true);
    assertEquals(refused.usage, { credits: {}, evidence: {} });
    assertEquals(refused.resources, undefined);
    assertEquals(refused.output, {
        code: "capacity_unavailable",
        error: "run.cloud cannot start another sandbox right now; try " +
            "again later",
    });
    const shown = JSON.stringify(refused.output);
    for (const text of ["host-ex", "excluded by health", "scheduler"]) {
        assert(!shown.includes(text), text);
    }
    // only input errors pass run.cloud's text through
    const other = await load([
        await LIST_EMPTY(),
        { status: 409, body: { error: "excluded by health: host-ex3 (oom)" } },
        await LIST_EMPTY(),
    ]);
    const refusedOther = await other.loaded.run({ body: {} });
    assertEquals(refusedOther.httpStatus, 409);
    assertEquals(refusedOther.output, {
        code: "create_refused",
        error: "run.cloud refused the sandbox create (HTTP 409)",
    });
    const input = await load([
        await LIST_EMPTY(),
        { status: 422, body: { error: "unknown image", code: "bad_image" } },
        await LIST_EMPTY(),
    ]);
    assertEquals((await input.loaded.run({ body: {} })).output, {
        error: "unknown image",
        code: "bad_image",
    });
    const limit = await load([
        await LIST_EMPTY(),
        ...await answersOf("synthetic-sandbox-create-limit"),
        await LIST_EMPTY(),
    ]);
    const limited = await limit.loaded.run({ body: {} });
    assertEquals(limited.httpStatus, 429);
    assertEquals(limited.resources, undefined);
    assertEquals(
        (limited.output as Record<string, Json>).code,
        "capacity_unavailable",
    );
    assert(!JSON.stringify(limited.output).includes("100"));
    const billing = await load([
        await LIST_EMPTY(),
        { status: 402, body: { error: "over the credit limit" } },
        await LIST_EMPTY(),
    ]);
    assertEquals((await billing.loaded.run({ body: {} })).httpStatus, 503);
});

Deno.test(`${ID}: a refusal destroys what an earlier attempt made before it settles, or fails the attempt when it cannot confirm`, async () => {
    const cleaned = await load([
        await LIST_EMPTY(),
        { status: 400, body: { error: "bad image" } },
        await LIST_FOUND(),
        { status: 202, body: { id: "sbx_1", state: "destroying" } },
        sandbox("destroying"),
    ]);
    const settled = await cleaned.loaded.run({ body: {} });
    assertEquals(settled.httpStatus, 400);
    assertEquals(methods(cleaned.sent), [
        "GET",
        "POST",
        "GET",
        "DELETE",
        "GET",
    ]);
    // the DELETE answered, but the fresh read still shows it running
    const unconfirmed = await load([
        await LIST_EMPTY(),
        { status: 400, body: { error: "bad image" } },
        await LIST_FOUND(),
        { status: 200, body: {} },
        sandbox("running"),
    ]);
    await assertRejects(
        () => unconfirmed.loaded.start({ body: {} }, RUN),
        Error,
        "not confirmed destroyed",
    );
    // the second list cannot be read
    const unreadable = await load([
        await LIST_EMPTY(),
        { status: 400, body: { error: "bad image" } },
        { status: 200, body: "<html>" },
    ]);
    await assertRejects(
        () => unreadable.loaded.start({ body: {} }, RUN),
        Error,
        "cannot tell",
    );
});

Deno.test(`${ID}: a run id that run.cloud cannot tag fails clearly before any call`, async () => {
    const { loaded, sent } = await load([]);
    const tick = await loaded.start({ body: {} }, { runId: "r".repeat(257) });
    assert(tick.kind === "COMPLETED");
    assertEquals(tick.httpStatus, 500);
    assertEquals((tick.output as Record<string, Json>).code, "run_id_too_long");
    assertEquals(sent.length, 0);
    // 256 characters is still a tag value
    const ok = await load([await LIST_EMPTY(), ACCEPTED]);
    assertEquals(
        (await ok.loaded.start({ body: {} }, { runId: "r".repeat(256) })).kind,
        "RUNNING",
    );
});

// The leak hunt's failing sequences (2026-12-01), as offline regressions. An
// attempt that can still be followed by a sandbox must fail, never settle.

Deno.test(`${ID}: S1-S4 and seeds 2, 15, 20, 23, 30: no attempt settles while an earlier create may have gone through`, async () => {
    const empty = await LIST_EMPTY();
    const sequences: [string, Answer[]][] = [
        ["S1 retry: list empty, POST 401", [empty, {
            status: 401,
            body: { error: "injected 401" },
        }]],
        ["S2 retry: list {}", [{ status: 200, body: {} }]],
        ["S3 retry: list empty, POST rate-limit 429", [empty, {
            status: 429,
            body: { error: "injected 429" },
        }]],
        ["S4 retry: list garbled", [{ status: 200, body: "<html>oops" }]],
        ["seed 2/15: list empty 2xx", [{ status: 200, body: "" }]],
        ["seed 20: POST went through, answer 403", [empty, {
            status: 403,
            body: { error: "injected 403" },
        }]],
        ["seed 23/30: POST went through, answer 429", [empty, {
            status: 429,
            body: { error: "injected 429" },
        }]],
        ["S1 first attempt: POST 503", [empty, {
            status: 503,
            body: { error: "injected 503" },
        }]],
    ];
    for (const [label, answers] of sequences) {
        const { loaded } = await load(answers);
        await assertRejects(
            () => loaded.start({ body: {} }, RUN),
            Error,
            undefined,
            label,
        );
    }
});

Deno.test(`${ID}: S6: at the workspace bound, a retry destroys the earlier attempt's sandbox before it refuses`, async () => {
    const ten: OwnedResource[] = Array.from({ length: 10 }, (_, n) => ({
        resource: "runcloud/sandbox",
        externalId: "sbx_full_" + n,
        data: { milliCpu: 125 },
    }));
    // the first list misses the in-flight create; the second finds it
    const { loaded, sent } = await load([
        await LIST_EMPTY(),
        await LIST_FOUND(),
        { status: 202, body: { id: "sbx_1", state: "destroying" } },
        sandbox("destroying"),
    ], ten);
    const tick = await loaded.start({ body: {} }, RUN);
    assert(tick.kind === "COMPLETED");
    assertEquals(tick.httpStatus, 429);
    assertEquals(
        (tick.output as Record<string, Json>).code,
        "workspace_sandbox_limit",
    );
    assertEquals(methods(sent), ["GET", "GET", "DELETE", "GET"]);
});

Deno.test(`${ID}: S5, seeds 24 and 47: a 404 or stateless read is never an end; a healthy sandbox is never destroyed`, async () => {
    for (
        const flaky of [
            { status: 404, body: { error: "not found" } },
            { status: 200, body: {} },
            { status: 200, body: "<html>oops" },
            { status: 429, body: { error: "rate limited" } },
        ] as Answer[]
    ) {
        const { loaded, sent } = await load([
            await LIST_EMPTY(),
            ACCEPTED,
            flaky,
            sandbox("running"),
        ]);
        const result = await loaded.run({ body: {} });
        assertEquals(result.httpStatus, 201, JSON.stringify(flaky));
        assertEquals(result.resources?.provisions?.[0].externalId, "sbx_1");
        assertEquals(methods(sent), ["GET", "POST", "GET", "GET"]);
    }
});

Deno.test(`${ID}: a sandbox that ends instead of running is destroyed, and the run settles only when a fresh read confirms it`, async () => {
    const { loaded, sent } = await load([
        await LIST_EMPTY(),
        ACCEPTED,
        ...await answersOf("synthetic-sandbox-create-failed").then((a) =>
            a.slice(1, 3)
        ),
        sandbox("destroyed"),
    ]);
    const result = await loaded.run({ body: {} });
    assertEquals(result.httpStatus, 502);
    assertEquals(result.isProviderError, true);
    assertEquals(result.resources, undefined);
    assertEquals(methods(sent), ["GET", "POST", "GET", "DELETE", "GET"]);
    // run.cloud's internal error text stays home
    assert(!JSON.stringify(result.output).includes("internal detail"));
    // a junk DELETE answer and a read that still shows it stopped confirm
    // nothing: the next tick destroys and reads again
    const junk = await load([
        await LIST_EMPTY(),
        ACCEPTED,
        sandbox("stopped"),
        { status: 200, body: "<html>" },
        sandbox("stopped"),
        sandbox("stopped"),
        { status: 202, body: {} },
        sandbox("destroying"),
    ]);
    const settled = await junk.loaded.run({ body: {} });
    assertEquals(settled.httpStatus, 502);
    assertEquals(methods(junk.sent), [
        "GET",
        "POST",
        "GET",
        "DELETE",
        "GET",
        "GET",
        "DELETE",
        "GET",
    ]);
});

Deno.test(`${ID}: a replayed key whose sandbox has ended is not owned again`, async () => {
    const { loaded, sent } = await load([
        await LIST_EMPTY(),
        ...await answersOf("synthetic-sandbox-create-replay-ended"),
        sandbox("destroyed"),
    ]);
    const result = await loaded.run({ body: {} });
    assertEquals(result.httpStatus, 502);
    assertEquals(result.resources, undefined);
    assertEquals(methods(sent), ["GET", "POST", "GET", "DELETE", "GET"]);
});

Deno.test(`${ID}: out of time, stop destroys the pending sandbox and confirms it; otherwise UNRESOLVED`, async () => {
    const started = async (after: Answer[]) => {
        const { loaded, sent } = await load([
            await LIST_EMPTY(),
            ACCEPTED,
            ...after,
        ]);
        const tick = await loaded.start({ body: {} }, RUN);
        assert(tick.kind === "RUNNING");
        return {
            stop: () => loaded.stop({ body: {} }, tick.state, RUN),
            sent,
        };
    };
    const done = await started([
        { status: 202, body: {} },
        sandbox("destroying"),
    ]);
    const stopped = await done.stop();
    assertEquals(stopped.kind, "COMPLETED");
    if (stopped.kind === "COMPLETED") {
        assertEquals(stopped.httpStatus, 504);
        assertEquals(stopped.resources, undefined);
    }
    // a 2xx DELETE whose sandbox still reads starting is no confirmation
    const still = await started([
        { status: 202, body: {} },
        sandbox("starting"),
    ]);
    assertEquals((await still.stop()).kind, "UNRESOLVED");
    const lost = await started(["lost", "lost"]);
    assertEquals((await lost.stop()).kind, "UNRESOLVED");
});

Deno.test(`${ID}: a stop with no sandbox id destroys what the run tag finds, and never creates; an unreadable list is UNRESOLVED`, async () => {
    const unit = await testSealedUnit(ID);
    const { loaded: starter } = await load([await LIST_EMPTY(), ACCEPTED]);
    const tick = await starter.start({ body: {} }, RUN);
    assert(tick.kind === "RUNNING");
    const { externalRunId: _, ...bare } = tick.state;
    const stopWith = async (answers: Answer[]) => {
        const { engine, sent } = scripted(answers, NO_SANDBOXES);
        const stopped = await (await engine.load(unit)).stop(
            { body: {} },
            bare,
            RUN,
        );
        return { stopped, sent };
    };
    const found = await stopWith([
        await LIST_FOUND(),
        { status: 202, body: {} },
        sandbox("destroying"),
    ]);
    assertEquals(found.stopped.kind, "COMPLETED");
    assertEquals(methods(found.sent), ["GET", "DELETE", "GET"]);
    assertEquals(
        found.sent[1].url,
        "https://api.run.cloud/run-cloud/sandboxes/sbx_1",
    );
    assertEquals(
        (await stopWith([await LIST_EMPTY()])).stopped.kind,
        "STOPPED_UNSETTLED",
    );
    // S8 by design: the host must alarm on an UNRESOLVED stop
    for (const answer of ["lost", { status: 200, body: {} }] as Answer[]) {
        assertEquals((await stopWith([answer])).stopped.kind, "UNRESOLVED");
    }
});

Deno.test(`${ID}: a retry finds its earlier sandbox by the run tag and continues, even with the workspace full`, async () => {
    const ten: OwnedResource[] = Array.from({ length: 10 }, (_, n) => ({
        resource: "runcloud/sandbox",
        externalId: "sbx_full_" + n,
        data: { milliCpu: 125 },
    }));
    const { loaded, sent } = await load(
        [await LIST_FOUND(), sandbox("running")],
        ten,
    );
    const result = await loaded.run({ body: {} });
    // no bound, no second create: the earlier attempt's sandbox is owned
    assertEquals(methods(sent), ["GET", "GET"]);
    assertEquals(result.httpStatus, 201);
    assertEquals(result.resources?.provisions?.[0].externalId, "sbx_1");
});

Deno.test(`${ID}: the run tag never reaches the caller or the stored record`, async () => {
    const { loaded } = await load([await LIST_FOUND(), {
        status: 200,
        body: {
            id: "sbx_1",
            state: "running",
            image_key: "internal-image-key",
            tags: { team: "a", "monid.run": "r" },
        },
    }]);
    const result = await loaded.run({ body: {} });
    const out = result.output as Record<string, Json>;
    assertEquals(out.tags, { team: "a" });
    assertEquals(out.image_key, undefined);
    assertEquals(
        (result.resources?.provisions?.[0].data as Record<string, Json>)
            .tags,
        { team: "a" },
    );
});

Deno.test(`${ID}: each workspace holds about 10 sandboxes and 16 vCPUs (a soft limit), checked before a create`, async () => {
    const row = (n: number, milliCpu: number): OwnedResource => ({
        resource: "runcloud/sandbox",
        externalId: "sbx_" + n,
        data: { milliCpu },
    });
    const ten = Array.from({ length: 10 }, (_, n) => row(n, 125));
    const full = await load([await LIST_EMPTY(), await LIST_EMPTY()], ten);
    const refused = await full.loaded.run({ body: {} });
    assertEquals(refused.httpStatus, 429);
    // the two run-tag lists only: no create
    assertEquals(methods(full.sent), ["GET", "GET"]);
    // 2 x 8 vCPU held: one more vCPU is over 16
    const big = await load(
        [await LIST_EMPTY(), await LIST_EMPTY()],
        [row(1, 8_000), row(2, 8_000)],
    );
    assertEquals(
        (await big.loaded.run({ body: { size: "s-1" } })).httpStatus,
        429,
    );
    assertEquals(methods(big.sent), ["GET", "GET"]);
    // the near-twin: nine held, one more of the smallest size goes through
    const nine = await load([await LIST_EMPTY(), ACCEPTED], ten.slice(1));
    assertEquals((await nine.loaded.start({ body: {} }, RUN)).kind, "RUNNING");
    assertEquals(methods(nine.sent), ["GET", "POST"]);
});

Deno.test(`${ID}: more than 32 tags is refused before any call`, async () => {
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
    const { loaded, sent } = await load([await LIST_EMPTY(), ACCEPTED]);
    delete tags.k32;
    assertEquals((await loaded.start({ body: { tags } }, RUN)).kind, "RUNNING");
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
