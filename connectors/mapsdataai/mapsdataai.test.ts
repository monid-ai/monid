import { assert, assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json, RunInput } from "@shared/core";
import type { Logger } from "@shared/logging";
import { directTransport, Engine } from "@monid/connector-engine";
import {
    assertInputAccepted,
    estimateEndpoint,
    HOST_LOGGERS,
    liveSkip,
    loadEndpoint,
    loadFixture,
    runEndpoint,
    testBundle,
    testSealedUnit,
} from "@shared/testing";

/**
 * The mapsdataai suite (fixture strategy v2): provider-level chains under
 * `fixtures/`, bound per endpoint through `{{request.url}}`. Every fixture is
 * `synthetic-` until `deno task record` runs against a real key.
 */

const chains = fromFileUrl(new URL("./fixtures/", import.meta.url));
const chain = (name: string) => loadFixture(`${chains}${name}.json`);

const JOBS = "mapsdataai#jobs";
const SCRAPE: RunInput = {
    body: {
        query: "Plumber",
        cities: [{ city: "Austin", state: "Texas" }],
        total_limit: 50,
    },
};

/** What the chains' 2 emails cost: $1.90 per 1,000 (provider.ts). */
const TWO_EMAILS = { default: 0.0038 };

/** The three free lookups, each with an input it accepts. */
const LOOKUPS: [string, { queryParams: Record<string, Json> }][] = [
    ["mapsdataai#categories", { queryParams: { q: "plumb" } }],
    ["mapsdataai#categories/validate", { queryParams: { name: "plumbers" } }],
    ["mapsdataai#regions", { queryParams: {} }],
];

const run = async (id: string, input: RunInput, fixture: string) =>
    runEndpoint({
        unit: await testSealedUnit(id),
        input,
        mode: "replay",
        fixture: await chain(fixture),
    });

/** One answer of the fake fetch: a response, or a call that fails in transit
 *  (`"lost"`), as a dropped connection does. */
type Answer = { status: number; body: unknown } | "lost";

/** An engine whose fetch answers `responses` in order (the last one again
 *  once they run out) and records what a replay cannot show: every request
 *  in order, what it sent, how long it may take, every wait, and what was
 *  logged. Only
 *  the waits move its clock (and 1 ms a look, as the engine asks to be past
 *  the deadline, not at it), so a run that never ends meets its budget.
 *  Every log line is recorded, then handed to `host` when there is one. */
const fake = (responses: Answer[], host?: Logger) => {
    const seen: string[] = [];
    const sent: { headers: Headers; body: unknown }[] = [];
    const slept: number[] = [];
    const allowed: number[] = [];
    let clock = Date.parse("2026-10-09T18:00:00Z");
    const logged: { level: string; fields: unknown }[] = [];
    const log = (level: "debug" | "info" | "warn" | "error") =>
    (
        message: string,
        fields?: Record<string, unknown>,
    ) => {
        logged.push({ level, fields });
        return host?.[level](message, fields);
    };
    const logger: Logger = {
        debug: log("debug"),
        info: log("info"),
        warn: log("warn"),
        error: log("error"),
        child: () => logger,
    };
    const transport = directTransport({
        params: () => Promise.resolve({ apiKey: "TEST_KEY" }),
        fetch: (target, init) => {
            const url = target instanceof Request ? target.url : String(target);
            const next = responses[Math.min(seen.length, responses.length - 1)];
            seen.push(`${init?.method ?? "GET"} ${new URL(url).pathname}`);
            sent.push({
                headers: new Headers(init?.headers),
                body: init?.body ? JSON.parse(String(init.body)) : undefined,
            });
            return next === "lost"
                ? Promise.reject(new TypeError("connection lost"))
                : Promise.resolve(
                    new Response(JSON.stringify(next.body), {
                        status: next.status,
                        headers: { "content-type": "application/json" },
                    }),
                );
        },
    });
    const engine = new Engine({
        transport: {
            execute: (request) => {
                allowed.push(request.timeouts.requestMs);
                return transport.execute(request);
            },
        },
        sleep: (ms) => {
            slept.push(ms);
            clock += ms;
            return Promise.resolve();
        },
        now: () => new Date(clock += 1),
        logger,
    });
    return { engine, seen, sent, slept, allowed, logged };
};

/** Run `/jobs` over a fixture chain on the fake engine, and check it made
 *  exactly the chain's calls. Not a replay: one that runs out of calls answers
 *  like a lost connection, which the poll waits out, so a poll that reads on
 *  would hang the suite instead of failing it. */
const runJob = async (fixture: string) => {
    const { calls } = await chain(fixture);
    const { engine, seen, logged } = fake(
        calls.map(({ res }) => ({ status: res.status, body: res.body })),
    );
    const loaded = await engine.load(await testSealedUnit(JOBS));
    const result = await loaded.run(SCRAPE);
    assertEquals(
        seen,
        calls.map(({ req }) =>
            `${req.method} ${
                req.url.replace("{{request.url}}", "/api/v1/jobs")
            }`
        ),
    );
    return { result, logged };
};

// --- provenance -------------------------------------------------------------

Deno.test("mapsdataai: one dollar pool, four endpoints, the v1 base url", async () => {
    const bundle = await testBundle();
    const provider = bundle.providers["mapsdataai"];
    assert(provider, "mapsdataai provider compiled");
    assertEquals(
        Object.keys(bundle.endpoints).filter((id) =>
            id.startsWith("mapsdataai#")
        )
            .sort(),
        [
            "mapsdataai#categories",
            "mapsdataai#categories/validate",
            "mapsdataai#jobs",
            "mapsdataai#regions",
        ],
    );
    assertEquals(
        bundle.endpoints[JOBS].request.url,
        "https://mapsdata.ai/api/v1/jobs",
    );
    assertEquals(bundle.endpoints[JOBS].usage.credits, {
        default: { label: "US dollars" },
    });
});

Deno.test("mapsdataai: usage fn provenance — one inject, one fromError", async () => {
    const bundle = await testBundle();
    const jobs = bundle.endpoints[JOBS];
    assert(jobs.output.fromError, "fromError compiled");
    for (const id of [JOBS, ...LOOKUPS.map(([id]) => id)]) {
        const doc = bundle.endpoints[id];
        assertEquals(doc.auth.inject.$fn.key, jobs.auth.inject.$fn.key, id);
        assertEquals(
            doc.output.fromError?.$fn.key,
            jobs.output.fromError.$fn.key,
            id,
        );
    }
});

Deno.test("mapsdataai: only /jobs polls and stops; the lookups share one start", async () => {
    const bundle = await testBundle();
    const { lifecycle: jobs } = bundle.endpoints[JOBS];
    assert(jobs?.poll && jobs.stop, "jobs is async");
    const starts = LOOKUPS.map(([id]) => {
        const { lifecycle } = bundle.endpoints[id];
        assert(lifecycle, id);
        assertEquals(Object.keys(lifecycle), ["start"], id);
        return lifecycle.start.$fn.key;
    });
    assertEquals(new Set(starts).size, 1);
    assert(starts[0] !== jobs.start.$fn.key, "jobs states its own start");
});

// --- mapsdataai#jobs --------------------------------------------------------

/** What the caller gets of a finished job: MapsData's record without its id,
 *  file flags and limits, and with one link. */
const DELIVERED = {
    status: "completed",
    progress: 100,
    query: "Plumber",
    list_name: "Plumber",
    country: "us",
    states: [],
    cities: [{ city: "Austin", state: "Texas" }],
    limit_basis: "emails",
    lead_count: 12,
    email_count: 2,
    stop_reason: "coverage_exhausted",
    error_message: null,
    export_error: null,
    created_at: "2026-10-09T18:00:00+00:00",
    started_at: "2026-10-09T18:00:05+00:00",
    completed_at: "2026-10-09T18:06:40+00:00",
    download_urls: {
        csv: "https://files.example.com/org_test/JOB1/Plumber.csv?signature=REDACTED",
    },
    download_urls_expire_at: "2026-10-10T18:07:00+00:00",
    warnings: [],
};

const ACCEPTED: Answer = {
    status: 202,
    body: { id: "JOB1", status: "queued" },
};

/** The job as `synthetic-job-stopped` ends it, with `changes`. */
const ended = async (changes: Record<string, unknown>): Promise<Answer> => {
    const { calls } = await chain("synthetic-job-stopped");
    return {
        status: 200,
        body: { ...calls[calls.length - 1].res.body as object, ...changes },
    };
};

Deno.test("mapsdataai#jobs: polls to completed and returns the emails-only CSV link, settled on email_count", async () => {
    const { result } = await runJob("synthetic-job-succeeded");

    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    // 2 emails of 12 businesses: the emails are what bills
    assertEquals(result.usage, {
        credits: TWO_EMAILS,
        evidence: { RESULT: 2 },
    });
    // the WHOLE output: no job id, file flags or limits, and no other link
    assertEquals(result.output, DELIVERED);
});

Deno.test("mapsdataai#jobs: a status outage and a link not signed yet keep the run alive", async () => {
    const { result } = await runJob("synthetic-job-transient");

    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage.credits, TWO_EMAILS);
    assertEquals(result.output, DELIVERED);
});

Deno.test("mapsdataai#jobs: a status read lost in transit, not answered or not understood keeps the run alive", async () => {
    const { calls } = await chain("synthetic-job-succeeded");
    const [submit, , done] = calls.map(({ res }) => ({
        status: res.status,
        body: res.body,
    }));
    for (
        const answer of [
            "lost",
            { status: 408, body: {} },
            { status: 425, body: {} },
            { status: 429, body: {} },
            { status: 500, body: {} },
            { status: 522, body: {} },
            // a status MapsData does not document is not an ending
            { status: 200, body: { id: "JOB1", status: "paused" } },
            { status: 200, body: {} },
        ] as Answer[]
    ) {
        const { engine, seen, slept, allowed, logged } = fake([
            submit,
            answer,
            done,
        ]);
        const loaded = await engine.load(await testSealedUnit(JOBS));
        const result = await loaded.run(SCRAPE);
        assertEquals(result.httpStatus, 200, JSON.stringify(answer));
        assertEquals(result.usage.credits, TWO_EMAILS);
        assertEquals(seen.length, 3);
        assertEquals(slept, [60_000, 60_000]);
        assertEquals(allowed, [120_000, 30_000, 30_000]);
        assertEquals(
            logged.filter(({ level }) => level === "warn").length,
            1,
            JSON.stringify(answer),
        );
    }

    // any other refusal is MapsData's answer: the run ends on it
    const { engine, seen } = fake([
        submit,
        {
            status: 404,
            body: { error: { code: "job_not_found", message: "Not found." } },
        },
        done,
    ]);
    const loaded = await engine.load(await testSealedUnit(JOBS));
    const gone = await loaded.run(SCRAPE);
    assertEquals(gone.httpStatus, 404);
    assertEquals(gone.usage, { credits: {}, evidence: {} });
    assertEquals(seen.length, 2);
});

Deno.test("mapsdataai#jobs: a scrape the account allowance cut short says so in the log, not to the caller", async () => {
    const { result, logged } = await runJob("synthetic-job-allowance-cut");

    const { stop_reason: _, ...rest } = DELIVERED;
    assertEquals(result.output, rest);
    assertEquals(result.usage.credits, TWO_EMAILS);
    assertEquals(
        logged.filter(({ level }) => level === "warn"),
        [
            // on the submit, then when the scrape ended at the allowance
            { level: "warn", fields: { requested: 50, granted: 40 } },
            { level: "warn", fields: undefined },
        ],
    );
});

Deno.test("mapsdataai#jobs: a completed job with no emails bills 0 and links nothing", async () => {
    const { result } = await runJob("synthetic-job-no-emails");

    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.output, {
        ...DELIVERED,
        email_count: 0,
        // the all-businesses file exists; the caller is not given it
        download_urls: { csv: null },
    });
    assertEquals(result.usage, { credits: {}, evidence: { RESULT: 0 } });
});

const EXPORT_FAILED = {
    code: "export_failed",
    message:
        "The scrape finished but its CSV file could not be built. Run mapsdataai#jobs again.",
};

Deno.test("mapsdataai#jobs: billed rows without a file are an error, never a charge", async () => {
    const { result, logged } = await runJob("synthetic-job-export-failed");

    assertEquals(result.httpStatus, 500);
    assertEquals(result.providerHttpStatus, 200);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    // the WHOLE output: the job itself is not in it
    assertEquals(result.output, {
        ...EXPORT_FAILED,
        raw: { error: EXPORT_FAILED },
    });
    // the operator learns how many emails MapsData counted, and why
    assertEquals(logged.filter(({ level }) => level === "error"), [{
        level: "error",
        fields: {
            jobId: "JOB1",
            emailCount: 3,
            exportError: "The result file could not be saved.",
        },
    }]);
});

Deno.test("mapsdataai#jobs: a failed scrape is zero-billed error data with the vendor's reason", async () => {
    const { result } = await runJob("synthetic-job-failed");

    assertEquals(result.httpStatus, 500);
    assertEquals(result.providerHttpStatus, 200);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    const error = {
        code: "job_failed",
        message: "The scrape stopped unexpectedly. No leads were billed.",
    };
    assertEquals(result.output, { ...error, raw: { error } });

    // with no reason given, and for a cancel this run did not ask for
    for (const status of ["failed", "cancelled"]) {
        const { engine } = fake([
            ACCEPTED,
            await ended({ status, error_message: null }),
        ]);
        const loaded = await engine.load(await testSealedUnit(JOBS));
        const ending = await loaded.run(SCRAPE);
        assertEquals(ending.httpStatus, 500, status);
        assertEquals(ending.usage, { credits: {}, evidence: {} }, status);
        const error = {
            code: `job_${status}`,
            message: `The scrape ended ${status}.`,
        };
        assertEquals(ending.output, { ...error, raw: { error } });
    }
});

Deno.test("mapsdataai#jobs: a stopped scrape settles the emails it delivered and returns their CSV", async () => {
    const loaded = await loadEndpoint({
        unit: await testSealedUnit(JOBS),
        input: SCRAPE,
        mode: "replay",
        fixture: await chain("synthetic-job-stopped"),
    });
    const started = await loaded.start(SCRAPE);
    assert(started.kind === "RUNNING");
    const stopped = await loaded.stop(SCRAPE, started.state);

    assert(stopped.kind === "COMPLETED");
    assertEquals(stopped.httpStatus, 200);
    assertEquals(stopped.usage, {
        credits: TWO_EMAILS,
        evidence: { RESULT: 2 },
    });
    assertEquals(stopped.output, {
        ...DELIVERED,
        status: "cancelled",
        stop_reason: "user_cancel",
    });
});

/** Start a scrape, stop it, and say what the stop answered and did. */
const stopAfter = async (answers: Answer[], host?: Logger) => {
    const { engine, seen, slept, allowed, logged } = fake([
        ACCEPTED,
        ...answers,
    ], host);
    const loaded = await engine.load(await testSealedUnit(JOBS));
    const started = await loaded.start(SCRAPE);
    assert(started.kind === "RUNNING");
    return {
        stopped: await loaded.stop(SCRAPE, started.state),
        seen: seen.slice(1),
        slept,
        allowed: allowed.slice(1),
        problems: logged.filter(({ level }) =>
            level === "warn" || level === "error"
        ),
    };
};
const CANCEL = "POST /api/v1/jobs/JOB1/cancel";
const READ = "GET /api/v1/jobs/JOB1";
const CANCELLING: Answer = {
    status: 200,
    body: { id: "JOB1", status: "cancelling", email_count: 0 },
};

Deno.test("mapsdataai#jobs: a stop with no CSV to hand over ends free, and only a lost file is an error in the log", async () => {
    const lost = (exportError: string | null) => ({
        level: "error",
        fields: { jobId: "JOB1", emailCount: 2, exportError },
    });
    for (
        const [changes, problem] of [
            [{ email_count: 0, downloads: {}, download_urls: null }, undefined],
            [
                { status: "failed", error_message: "Lost." },
                { level: "warn", fields: { jobId: "JOB1" } },
            ],
            [{ downloads: { csv: false } }, lost(null)],
            [{ export_error: "Not saved." }, lost("Not saved.")],
            [
                { status: "completed", export_error: "Not saved." },
                lost("Not saved."),
            ],
        ] as const
    ) {
        const { stopped, seen, problems } = await stopAfter([
            CANCELLING,
            await ended(changes),
        ]);
        const label = JSON.stringify(changes);
        assertEquals(stopped, { kind: "STOPPED_UNSETTLED" }, label);
        assertEquals(seen, [CANCEL, READ], label);
        assertEquals(problems, problem === undefined ? [] : [problem], label);
    }
});

Deno.test("mapsdataai#jobs: a job that finished without emails before the stop is returned, for 0", async () => {
    const { stopped } = await stopAfter([
        CANCELLING,
        await ended({
            status: "completed",
            stop_reason: "coverage_exhausted",
            email_count: 0,
            downloads: {},
            download_urls: null,
            download_urls_expire_at: null,
        }),
    ]);
    assert(stopped.kind === "COMPLETED");
    assertEquals(stopped.httpStatus, 200);
    assertEquals(stopped.usage, { credits: {}, evidence: { RESULT: 0 } });
    assertEquals(stopped.output, {
        ...DELIVERED,
        email_count: 0,
        download_urls: null,
        download_urls_expire_at: null,
    });
});

Deno.test("mapsdataai#jobs: an email_count that is not a whole number bills 0, with a warning in the log", async () => {
    for (const count of [undefined, null, "2", -1, 1.5]) {
        const job = await ended({ status: "completed", email_count: count });
        const problem = {
            level: "warn",
            fields: { jobId: "JOB1", emailCount: String(count) },
        };

        const { engine, logged } = fake([ACCEPTED, job]);
        const loaded = await engine.load(await testSealedUnit(JOBS));
        const result = await loaded.run(SCRAPE);
        assertEquals(result.httpStatus, 200, String(count));
        assertEquals(result.usage, { credits: {}, evidence: { RESULT: 0 } });
        assertEquals(
            (result.output as { download_urls: Json }).download_urls,
            DELIVERED.download_urls,
        );
        assertEquals(logged.filter(({ level }) => level === "warn"), [problem]);

        // a job that had finished when the stop read it: the same
        const late = await stopAfter([CANCELLING, job]);
        assert(late.stopped.kind === "COMPLETED", String(count));
        assertEquals(late.stopped.usage, result.usage);
        assertEquals(late.stopped.output, result.output);
        assertEquals(late.problems, [problem]);

        // one our cancel ended has nothing to hand over
        const cut = await stopAfter([
            CANCELLING,
            await ended({ email_count: count }),
        ]);
        assertEquals(cut.stopped, { kind: "STOPPED_UNSETTLED" }, String(count));
        assertEquals(cut.problems, [problem]);
    }
});

Deno.test("mapsdataai#jobs: emails without a file are an error on either sign of it", async () => {
    for (
        const changes of [
            { export_error: "Not saved." },
            { downloads: { csv: false } },
            { downloads: {} },
        ]
    ) {
        const { engine } = fake([
            ACCEPTED,
            await ended({ status: "completed", ...changes }),
        ]);
        const loaded = await engine.load(await testSealedUnit(JOBS));
        const result = await loaded.run(SCRAPE);
        assertEquals(result.httpStatus, 500, JSON.stringify(changes));
        assertEquals(result.usage, { credits: {}, evidence: {} });
        assertEquals(result.output, {
            ...EXPORT_FAILED,
            raw: { error: EXPORT_FAILED },
        });
    }
});

Deno.test("mapsdataai#jobs: the submit's warnings reach the caller, finished or stopped", async () => {
    const warnings = ["'Plumber' is rarely used in this country."];
    const accepted: Answer = {
        status: 202,
        body: { id: "JOB1", status: "queued", warnings },
    };
    const { engine } = fake([
        accepted,
        CANCELLING, // any read that finds the job running
        await ended({ status: "completed" }),
    ]);
    const loaded = await engine.load(await testSealedUnit(JOBS));
    const result = await loaded.run(SCRAPE);
    assertEquals((result.output as { warnings: Json }).warnings, warnings);

    const other = fake([accepted, CANCELLING, await ended({})]);
    const stoppable = await other.engine.load(await testSealedUnit(JOBS));
    const started = await stoppable.start(SCRAPE);
    assert(started.kind === "RUNNING");
    const stopped = await stoppable.stop(SCRAPE, started.state);
    assert(stopped.kind === "COMPLETED");
    assertEquals((stopped.output as { warnings: Json }).warnings, warnings);
});

Deno.test("mapsdataai#jobs: the submit counts emails unless told otherwise, under one key per run", async () => {
    for (
        const [given, sentBasis] of [
            [{}, "emails"],
            [{ limit_basis: "rows" }, "rows"],
        ] as const
    ) {
        const { engine, sent } = fake([ACCEPTED, await ended({})]);
        const loaded = await engine.load(await testSealedUnit(JOBS));
        const body = { ...SCRAPE.body as object, ...given };
        await loaded.start({ body }, { runId: "run_1" });
        assertEquals(sent[0].body, { ...body, limit_basis: sentBasis });
        assertEquals(sent[0].headers.get("idempotency-key"), "run_1:submit");
    }
});

Deno.test("mapsdataai#jobs: a stop reads on through lost calls and a link not signed yet", async () => {
    const done = await ended({});
    // each lost read is logged: a host logger that fails there changes
    // neither the reads nor what settles
    for (const { logger } of HOST_LOGGERS) {
        const { stopped, seen, slept, allowed } = await stopAfter([
            "lost", // the cancel: the next round sends it again
            "lost",
            { status: 503, body: {} }, // not taken: so does the next
            { status: 503, body: {} },
            CANCELLING, // taken: never sent again
            "lost",
            await ended({ download_urls: null }),
            done,
        ], logger);
        assert(stopped.kind === "COMPLETED");
        assertEquals(stopped.usage.credits, TWO_EMAILS);
        assertEquals(seen, [
            CANCEL,
            READ,
            CANCEL,
            READ,
            CANCEL,
            READ,
            READ,
            READ,
        ]);
        assertEquals(slept, [5_000, 5_000, 5_000, 5_000]);
        assertEquals(new Set(allowed), new Set([5_000]));
    }

    // 409: the job had already ended, so it settles on the first read
    const late = await stopAfter([
        {
            status: 409,
            body: { error: { code: "job_not_cancellable", message: "Done." } },
        },
        await ended({ status: "completed" }),
    ]);
    assert(late.stopped.kind === "COMPLETED");
    assertEquals(late.stopped.usage.credits, TWO_EMAILS);
    assertEquals(late.seen, [CANCEL, READ]);
});

Deno.test("mapsdataai#jobs: every stop round reads the job, the last included, even when no cancel gets through", async () => {
    const done = await ended({ status: "completed" });
    for (const cancel of ["lost", { status: 429, body: {} }] as Answer[]) {
        const first = await stopAfter([cancel, done]);
        assert(first.stopped.kind === "COMPLETED");
        assertEquals(first.stopped.usage.credits, TWO_EMAILS);
        assertEquals(first.seen, [CANCEL, READ]);

        // 8 rounds find it running, the 9th and last finds it ended
        const last = await stopAfter([
            ...Array.from({ length: 8 }, () => [cancel, CANCELLING]).flat(),
            cancel,
            done,
        ]);
        assert(last.stopped.kind === "COMPLETED");
        assertEquals(last.stopped.usage.credits, TWO_EMAILS);
        assertEquals(last.seen, Array(9).fill([CANCEL, READ]).flat());
        assertEquals(last.slept, Array(8).fill(5_000));
    }
});

Deno.test("mapsdataai#jobs: a job still running after the last stop read is UNRESOLVED, never settled at nothing", async () => {
    for (const answer of [CANCELLING, "lost"] as Answer[]) {
        const { stopped, seen, slept } = await stopAfter([answer]);
        assertEquals(stopped.kind, "UNRESOLVED");
        // the last read comes 40 s of waiting after the stop
        assertEquals(slept, Array(8).fill(5_000));
        // a cancel taken at once is one call, one never taken is 9
        assertEquals(seen.length, answer === "lost" ? 18 : 10);
    }
});

Deno.test("mapsdataai#jobs: a rejected submit is data, never a job", async () => {
    const result = await run(
        JOBS,
        {
            body: {
                query: "plumbers near me",
                states: ["Texas"],
                total_limit: 50,
            },
        },
        "synthetic-submit-rejected",
    );

    assertEquals(result.httpStatus, 400);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    const output = result.output as {
        message: string;
        code: string;
        field: string;
    };
    assertEquals(output.code, "unsupported_query");
    assertEquals(output.field, "query");
});

Deno.test("mapsdataai: an error about the platform's account reads as the provider being unavailable", async () => {
    const refusal = (code: string) => ({
        error: {
            code,
            message: "Your organization has 12 leads left. Go to Billing.",
            details: { leads_remaining: 12 },
            request_id: "req_test",
        },
    });
    for (
        const [status, code] of [
            [402, "lead_limit_reached"],
            [402, "org_past_due"],
            [403, "org_cancelled"],
            [403, "org_blocked"],
        ] as const
    ) {
        for (
            // on the submit, on a status read, and on each lookup
            const [id, input, answers] of [
                [JOBS, SCRAPE, []],
                [JOBS, SCRAPE, [ACCEPTED]],
                ...LOOKUPS.map(([id, input]) => [id, input, []]),
            ] as [string, RunInput, Answer[]][]
        ) {
            const { engine, logged } = fake([
                ...answers,
                { status, body: refusal(code) },
            ]);
            const loaded = await engine.load(await testSealedUnit(id));
            const result = await loaded.run(input);
            assertEquals(result.httpStatus, 402, `${id} ${code}`);
            // MapsData's own status, when it was another one
            assertEquals(
                result.providerHttpStatus,
                status === 402 ? undefined : status,
            );
            assertEquals(result.isProviderError, true);
            assertEquals(result.usage, { credits: {}, evidence: {} });
            // the WHOLE output: nothing of the vendor's answer is left
            assertEquals(result.output, {
                message:
                    "The provider is temporarily unavailable. Please try again later.",
                code: "billing_required",
            });
            // the operator still learns which one it was
            assertEquals(
                logged.filter(({ level }) => level === "error"),
                [{ level: "error", fields: { code } }],
            );
        }
    }

    // a full queue is the caller's to retry, and any other 403 its own to
    // read: as MapsData sent them
    for (
        const [status, code] of [
            [409, "queue_depth_exceeded"],
            [403, "insufficient_scope"],
        ] as const
    ) {
        for (const [id, input] of [[JOBS, SCRAPE], LOOKUPS[0]] as const) {
            const body = refusal(code);
            const { engine } = fake([{ status, body }]);
            const loaded = await engine.load(await testSealedUnit(id));
            const result = await loaded.run(input);
            assertEquals(result.httpStatus, status, `${id} ${code}`);
            assertEquals(result.output, {
                message: body.error.message,
                code,
                raw: body,
            });
        }
    }
});

Deno.test("mapsdataai#jobs: a 401 is data, zero usage", async () => {
    const result = await run(JOBS, SCRAPE, "synthetic-unauthorized");

    assertEquals(result.httpStatus, 401);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(
        (result.output as { code: string }).code,
        "invalid_api_key",
    );
});

Deno.test("mapsdataai#jobs: dry_run settles on the submit and bills 0", async () => {
    const result = await run(
        JOBS,
        { body: { ...SCRAPE.body as object, dry_run: true } },
        "synthetic-dry-run",
    );

    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, { credits: {}, evidence: { RESULT: 0 } });
    // the WHOLE output: the plan's limits show the account's allowance
    assertEquals(result.output, {
        would_create: true,
        query_terms: ["Plumber"],
        states: [],
        cities: [{ city: "Austin", state: "Texas" }],
        country: "us",
        limit_basis: "emails",
        warnings: [],
    });
});

Deno.test("mapsdataai#jobs: the estimate is total_limit, and 0 for a dry run", async () => {
    const unit = await testSealedUnit(JOBS);
    const promised = await estimateEndpoint(unit, SCRAPE);
    assertEquals(promised.evidence, { RESULT: 50 });
    assertEquals(promised.credits, { default: 0.095 });

    const dry = await estimateEndpoint(unit, {
        body: { ...SCRAPE.body as object, dry_run: true },
    });
    assertEquals(dry.credits, {});

    // counting rows instead of emails does not raise the ceiling: the
    // vendor trims the delivered list to total_limit either way
    const rows = await estimateEndpoint(unit, {
        body: { ...SCRAPE.body as object, limit_basis: "rows" },
    });
    assertEquals(rows.credits, { default: 0.095 });
});

Deno.test("mapsdataai#jobs: schema gates", async () => {
    const unit = await testSealedUnit(JOBS);
    const fixture = await chain("synthetic-dry-run");
    const rejects = (body: Record<string, Json>) =>
        assertRejects(
            () =>
                runEndpoint({ unit, input: { body }, mode: "replay", fixture }),
            Error,
            "INVALID_INPUT",
        );
    // total_limit is the estimate's basis: required
    await rejects({ query: "Plumber", states: ["Texas"] });
    await rejects({ query: "Plumber", states: ["Texas"], total_limit: 0 });
    // past MapsData's per-scrape ceiling, whose own value passes
    await rejects({ query: "Plumber", states: ["Texas"], total_limit: 50_001 });
    assertEquals(
        (await estimateEndpoint(unit, {
            body: { query: "Plumber", states: ["Texas"], total_limit: 50_000 },
        })).credits,
        { default: 95 },
    );
    // only the four supported countries
    await rejects({
        query: "Plumber",
        states: ["Texas"],
        total_limit: 10,
        country: "de",
    });
    // limit_basis is emails or rows, nothing else
    await rejects({
        query: "Plumber",
        states: ["Texas"],
        total_limit: 10,
        limit_basis: "businesses",
    });
    // client_id and list_name are deliberately not exposed (one shared
    // workspace)
    for (const field of ["client_id", "list_name"]) {
        await rejects({
            query: "Plumber",
            states: ["Texas"],
            total_limit: 10,
            [field]: "other",
        });
    }
    // exactly one of states and cities, and something in it
    const area = { query: "Plumber", total_limit: 10 };
    const cities = [{ city: "Austin", state: "Texas" }];
    await rejects(area);
    await rejects({ ...area, states: ["Texas"], cities });
    await rejects({ ...area, states: [] });
    await rejects({ ...area, states: [""] });
    await rejects({ ...area, cities: [] });
    for (
        const body of [
            { ...area, states: ["Texas"], dry_run: true },
            { ...area, cities, dry_run: true },
        ] as Json[]
    ) {
        await assertInputAccepted({
            unit,
            input: { body },
            mode: "replay",
            fixture,
        });
    }
    // and the complement: a full, valid body clears validation
    await assertInputAccepted({
        unit,
        input: {
            body: {
                query: "Plumber, Electrician",
                country: "ca",
                states: ["Ontario"],
                total_limit: 25,
                limit_basis: "rows",
                max_emails_per_company: 1,
                min_reviews: 5,
                max_reviews: 500,
                include_variants: false,
                dry_run: true,
            },
        },
        mode: "replay",
        fixture,
    });
});

// --- lookups ----------------------------------------------------------------

Deno.test("mapsdataai#categories/validate: resolves a term, free", async () => {
    const result = await run(
        "mapsdataai#categories/validate",
        { queryParams: { name: "plumbers", country: "ca" } },
        "synthetic-categories-validate-ok",
    );
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, {
        valid: true,
        canonical: "Plumber",
        suggestions: [],
        rare_in_country: false,
        local_alternatives: [],
    });
});

Deno.test("mapsdataai#categories: searches, free, q required", async () => {
    const result = await run(
        "mapsdataai#categories",
        { queryParams: { q: "plumb", country: "ca" } },
        "synthetic-categories-ok",
    );
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(
        (result.output as { data: unknown[] }).data.length,
        2,
    );

    const unit = await testSealedUnit("mapsdataai#categories");
    await assertRejects(
        async () =>
            runEndpoint({
                unit,
                input: { queryParams: {} },
                mode: "replay",
                fixture: await chain("synthetic-categories-ok"),
            }),
        Error,
        "INVALID_INPUT",
    );
});

Deno.test("mapsdataai: every endpoint takes the same five countries", async () => {
    for (
        const [id, input] of [
            [JOBS, SCRAPE],
            ...LOOKUPS,
        ] as [string, { [part: string]: Record<string, Json> }][]
    ) {
        const unit = await testSealedUnit(id);
        const [part, value] = Object.entries(input)[0];
        const of = (country: string) =>
            estimateEndpoint(unit, { [part]: { ...value, country } });
        for (const country of ["us", "ca", "uk", "au", "eu"]) await of(country);
        await assertRejects(() => of("de"), Error, "INVALID_INPUT", id);
    }
});

Deno.test("mapsdataai#regions: lists a country's regions, free", async () => {
    const result = await run(
        "mapsdataai#regions",
        { queryParams: { country: "ca" } },
        "synthetic-regions-ok",
    );
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, {
        country: "ca",
        country_name: "Canada",
        regions: ["Alberta", "British Columbia"],
    });
});

Deno.test("mapsdataai: a lookup MapsData refuses is data, zero usage", async () => {
    const { calls: [{ res }] } = await chain("synthetic-unauthorized");
    for (const [id, input] of LOOKUPS) {
        const { engine, seen } = fake([{ status: res.status, body: res.body }]);
        const loaded = await engine.load(await testSealedUnit(id));
        const result = await loaded.run(input);
        assertEquals(result.httpStatus, 401, id);
        assertEquals(result.isProviderError, true, id);
        assertEquals(result.usage, { credits: {}, evidence: {} }, id);
        assertEquals(result.output, {
            message: "That API key is not valid.",
            code: "invalid_api_key",
            raw: res.body,
        }, id);
        assertEquals(seen.length, 1, id);
    }
});

// --- live -------------------------------------------------------------------

Deno.test({
    name:
        "mapsdataai live: category check and a dry run (shape only, spends nothing)",
    ignore: liveSkip("mapsdataai"),
    fn: async () => {
        const check = await runEndpoint({
            unit: await testSealedUnit("mapsdataai#categories/validate"),
            input: { queryParams: { name: "plumbers" } },
            mode: "live",
        });
        assertEquals(check.httpStatus, 200);
        assertEquals(
            typeof (check.output as { valid: boolean }).valid,
            "boolean",
        );

        const dry = await runEndpoint({
            unit: await testSealedUnit(JOBS),
            input: { body: { ...SCRAPE.body as object, dry_run: true } },
            mode: "live",
        });
        assertEquals(dry.httpStatus, 200);
        assertEquals(
            (dry.output as { would_create: boolean }).would_create,
            true,
        );
        assertEquals(dry.usage.credits, {});
    },
});

Deno.test({
    name:
        "mapsdataai live: category search and regions (shape only, spends nothing)",
    ignore: liveSkip("mapsdataai"),
    fn: async () => {
        const found = await runEndpoint({
            unit: await testSealedUnit("mapsdataai#categories"),
            input: { queryParams: { q: "plumb", country: "ca", limit: 5 } },
            mode: "live",
        });
        assertEquals(found.httpStatus, 200);
        assertEquals(found.usage, { credits: {}, evidence: {} });
        const { data } = found.output as { data: { name: string }[] };
        assert(data.length > 0 && data.length <= 5);
        assertEquals(typeof data[0].name, "string");

        const listed = await runEndpoint({
            unit: await testSealedUnit("mapsdataai#regions"),
            input: { queryParams: { country: "ca" } },
            mode: "live",
        });
        assertEquals(listed.httpStatus, 200);
        assertEquals(listed.usage, { credits: {}, evidence: {} });
        const { regions } = listed.output as { regions: string[] };
        assert(regions.length > 0);
        assertEquals(typeof regions[0], "string");
    },
});
