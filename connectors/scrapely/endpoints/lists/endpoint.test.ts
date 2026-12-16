import { assert, assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import {
    directTransport,
    Engine,
    EngineError,
    EngineErrorCode,
} from "@monid/connector-engine";
import {
    estimateEndpoint,
    loadEndpoint,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const ID = "scrapely#lists";
const chains = fromFileUrl(new URL("../../fixtures/", import.meta.url));
const LIST_ID = "2636962f-518f-4e7d-ae9b-e62725999ec5";

Deno.test(`${ID} job succeeded: parks RUNNING, polls to completed, settles on the job meter`, async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: {
            body: { handle: "theodormarcu", type: "followers", max_users: 3 },
        },
        mode: "replay",
        fixture: await loadFixture(`${chains}list-succeeded.json`),
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    // users_count 3 (the whole job) x $0.00001, agreeing with list.charged_usd
    assertEquals(result.usage, {
        credits: { default: 0.00003 },
        evidence: { RESULT: 3 },
    });
    const output = result.output as {
        list: { id: string; status: string; charged_usd: number };
        users: unknown[];
        next_after_id: number | null;
    };
    // the first page of users rides beside the job, which carries the id
    // the free readers need
    assertEquals(output.list.status, "completed");
    assertEquals(output.list.id, "2636962f-518f-4e7d-ae9b-e62725999ec5");
    assertEquals(output.users.length, 2);
    assertEquals(output.next_after_id, null);
});

Deno.test(`${ID} job failed with nobody scraped: synthesized error, free`, async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: {
            body: { handle: "zzqxnohandle99", type: "followers", max_users: 1 },
        },
        mode: "replay",
        fixture: await loadFixture(`${chains}list-failed.json`),
    });
    assertEquals(result.httpStatus, 500);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(
        (result.output as { message: string }).message,
        "handle_not_found",
    );
});

Deno.test(`${ID} job stopped after charging: settles as a 200 with the users`, async () => {
    const base = await loadFixture(`${chains}list-succeeded.json`);
    const fixture = structuredClone(base);
    const stopped = fixture.calls[2].res.body as {
        list: Record<string, unknown>;
    };
    stopped.list.status = "stopped";
    stopped.list.stop_reason = "insufficient_balance";
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: {
            body: { handle: "theodormarcu", type: "followers", max_users: 3 },
        },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage.evidence, { RESULT: 3 });
});

Deno.test(`${ID} estimate: max_users is the exact ceiling, any type`, async () => {
    const unit = await testSealedUnit(ID);
    for (const type of ["followers", "following", "verified_followers"]) {
        assertEquals(
            await estimateEndpoint(unit, {
                body: { handle: "paulg", type, max_users: 5000 },
            }),
            { credits: { default: 0.05 }, evidence: { RESULT: 5000 } },
        );
    }
});

Deno.test(`${ID}: an unbounded scrape is refused before the wire`, async () => {
    const unit = await testSealedUnit(ID);
    await assertRejects(
        () =>
            runEndpoint({
                unit,
                input: { body: { handle: "paulg" } },
                mode: "replay",
                fixture: {
                    name: "none",
                    description: "unused",
                    calls: [],
                } as never,
            }),
        Error,
        "INVALID_INPUT",
    );
});

Deno.test(`${ID} stop: no cancel route, so a running job is UNRESOLVED and a finished one settles`, async () => {
    const base = await loadFixture(`${chains}list-succeeded.json`);
    const input = {
        body: { handle: "theodormarcu", type: "followers", max_users: 3 },
    };
    const unit = await testSealedUnit(ID);
    // still pending at stop: the job keeps charging upstream
    {
        const loaded = await loadEndpoint({
            unit,
            input,
            mode: "replay",
            fixture: { ...base, calls: [base.calls[0], base.calls[1]] },
        });
        const started = await loaded.start(input);
        assert(started.kind === "RUNNING");
        const stopped = await loaded.stop(input, started.state);
        assertEquals(stopped.kind, "UNRESOLVED");
    }
    // finished by the time of the stop: settled and billed like a poll
    {
        const loaded = await loadEndpoint({
            unit,
            input,
            mode: "replay",
            fixture: { ...base, calls: [base.calls[0], base.calls[2]] },
        });
        const started = await loaded.start(input);
        assert(started.kind === "RUNNING");
        const stopped = await loaded.stop(input, started.state);
        assert(stopped.kind === "COMPLETED");
        assertEquals(stopped.usage, {
            credits: { default: 0.00003 },
            evidence: { RESULT: 3 },
        });
    }
});

Deno.test(`${ID} poll: an unreadable status (a 401 from a revoked key) keeps the run alive, never settles zero`, async () => {
    const base = await loadFixture(`${chains}list-succeeded.json`);
    const unauthorized = structuredClone(base.calls[1]);
    unauthorized.res = { status: 401, body: { error: "Unauthorized" } };
    const input = {
        body: { handle: "theodormarcu", type: "followers", max_users: 3 },
    };
    const loaded = await loadEndpoint({
        unit: await testSealedUnit(ID),
        input,
        mode: "replay",
        fixture: { ...base, calls: [base.calls[0], unauthorized] },
    });
    const started = await loaded.start(input);
    assert(started.kind === "RUNNING");
    const polled = await loaded.poll(input, started.state);
    assertEquals(polled.kind, "RUNNING");
});

Deno.test(`${ID} poll: a transport failure on the status read keeps the run alive`, async () => {
    const base = await loadFixture(`${chains}list-succeeded.json`);
    const input = {
        body: { handle: "theodormarcu", type: "followers", max_users: 3 },
    };
    // no recorded status call: the replay transport rejects it, as a reset
    const loaded = await loadEndpoint({
        unit: await testSealedUnit(ID),
        input,
        mode: "replay",
        fixture: { ...base, calls: [base.calls[0]] },
    });
    const started = await loaded.start(input);
    assert(started.kind === "RUNNING");
    const polled = await loaded.poll(input, started.state);
    assertEquals(polled.kind, "RUNNING");
});

Deno.test(`${ID} run budget: a job still running at runMs ends TIMEOUT (stop: UNRESOLVED), never zero-billed`, async () => {
    const json = (status: number, body: unknown) =>
        new Response(JSON.stringify(body), {
            status,
            headers: { "content-type": "application/json" },
        });
    const list = { id: LIST_ID, status: "running", users_count: 0 };
    for (const statusRead of ["running", "unreadable"] as const) {
        const seen: string[] = [];
        // each clock read advances an hour, so runMs runs out after a few
        // polls without waiting on wall time
        let fakeMs = 0;
        const engine = new Engine({
            transport: directTransport({
                params: () => Promise.resolve({ apiKey: "test-key" }),
                fetch: (input, init) => {
                    const method = (init as { method?: string })?.method ??
                        "GET";
                    seen.push(method);
                    if (method === "POST") {
                        return Promise.resolve(json(201, { list }));
                    }
                    if (statusRead === "unreadable") {
                        return Promise.reject(new Error("connection reset"));
                    }
                    return Promise.resolve(json(200, { list }));
                },
            }),
            sleep: () => Promise.resolve(),
            now: () => new Date(fakeMs += 3_600_000),
        });
        const loaded = await engine.load(await testSealedUnit(ID));
        const error = await assertRejects(() =>
            loaded.run({
                body: {
                    handle: "theodormarcu",
                    type: "followers",
                    max_users: 3,
                },
            })
        );
        assert(error instanceof EngineError, statusRead);
        assertEquals(error.code, EngineErrorCode.TIMEOUT, statusRead);
        assert(error.message.includes("(stop: UNRESOLVED)"), statusRead);
        // started once, then only status reads — the last is stop's
        assertEquals(seen[0], "POST");
        assert(seen.slice(1).every((m) => m === "GET"), statusRead);
    }
});

Deno.test(`${ID} poll: a transport failure on the users page settles on the job body`, async () => {
    const base = await loadFixture(`${chains}list-succeeded.json`);
    // no recorded /users call: the replay transport rejects it, as a reset
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: {
            body: { handle: "theodormarcu", type: "followers", max_users: 3 },
        },
        mode: "replay",
        fixture: { ...base, calls: base.calls.slice(0, 3) },
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage, {
        credits: { default: 0.00003 },
        evidence: { RESULT: 3 },
    });
    assertEquals("users" in (result.output as Record<string, unknown>), false);
});

Deno.test(`${ID} stop: an unreadable job stays UNRESOLVED; a failed job that charged settles`, async () => {
    const base = await loadFixture(`${chains}list-succeeded.json`);
    const input = {
        body: { handle: "theodormarcu", type: "followers", max_users: 3 },
    };
    const unit = await testSealedUnit(ID);
    // the status read times out / resets: the job may still be charging
    {
        const loaded = await loadEndpoint({
            unit,
            input,
            mode: "replay",
            fixture: { ...base, calls: [base.calls[0]] },
        });
        const started = await loaded.start(input);
        assert(started.kind === "RUNNING");
        const stopped = await loaded.stop(input, started.state);
        assert(stopped.kind === "UNRESOLVED");
        assert(stopped.reason?.includes(LIST_ID));
        assertEquals(stopped.state?.externalRunId, LIST_ID);
    }
    // failed after scraping some users: billed like a poll, not UNRESOLVED
    {
        const failed = structuredClone(base.calls[2]);
        const job = (failed.res.body as { list: Record<string, unknown> })
            .list;
        job.status = "failed";
        job.error = "account_protected";
        const loaded = await loadEndpoint({
            unit,
            input,
            mode: "replay",
            fixture: { ...base, calls: [base.calls[0], failed] },
        });
        const started = await loaded.start(input);
        assert(started.kind === "RUNNING");
        const stopped = await loaded.stop(input, started.state);
        assert(stopped.kind === "COMPLETED");
        assertEquals(stopped.usage, {
            credits: { default: 0.00003 },
            evidence: { RESULT: 3 },
        });
    }
});
