import { assert, assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json, RunInput } from "@shared/core";
import type { Logger } from "@shared/logging";
import { directTransport, Engine } from "@monid/connector-engine";
import {
    assertInputAccepted,
    estimateEndpoint,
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
 *  in order, how long each may take, every wait, and what was logged. Only
 *  the waits move its clock (and 1 ms a look, as the engine asks to be past
 *  the deadline, not at it), so a run that never ends meets its budget. */
const fake = (responses: Answer[]) => {
    const seen: string[] = [];
    const slept: number[] = [];
    const allowed: number[] = [];
    let clock = Date.parse("2026-10-09T18:00:00Z");
    const logged: { level: string; fields: unknown }[] = [];
    const log = (level: string) => (_: string, fields?: unknown) => {
        logged.push({ level, fields });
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
    return { engine, seen, slept, allowed, logged };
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

Deno.test("mapsdataai: one leads pool, bearer auth, the v1 base url", async () => {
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

Deno.test("mapsdataai: only /jobs carries a lifecycle", async () => {
    const bundle = await testBundle();
    assert(bundle.endpoints[JOBS].lifecycle?.poll, "jobs is async");
    for (const [id] of LOOKUPS) {
        assertEquals(bundle.endpoints[id].lifecycle, undefined, id);
    }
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

Deno.test("mapsdataai#jobs: polls to completed and returns the emails-only CSV link, settled on email_count", async () => {
    const { result } = await runJob("synthetic-job-succeeded");

    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    // 2 emails of 12 businesses: the emails are what bills
    assertEquals(result.usage, {
        credits: { default: 2 },
        evidence: { RESULT: 2 },
    });
    // the WHOLE output: no job id, file flags or limits, and no other link
    assertEquals(result.output, DELIVERED);
});

Deno.test("mapsdataai#jobs: a status outage and a link not signed yet keep the run alive", async () => {
    const { result } = await runJob("synthetic-job-transient");

    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage.credits, { default: 2 });
    assertEquals(result.output, DELIVERED);
});

Deno.test("mapsdataai#jobs: a status read lost in transit, or not answered, keeps the run alive", async () => {
    const { calls } = await chain("synthetic-job-succeeded");
    const [submit, , done] = calls.map(({ res }) => ({
        status: res.status,
        body: res.body,
    }));
    for (
        const answer of [
            "lost",
            { status: 408, body: {} },
            { status: 429, body: {} },
            { status: 500, body: {} },
            { status: 522, body: {} },
        ] as Answer[]
    ) {
        const { engine, seen, slept } = fake([submit, answer, done]);
        const loaded = await engine.load(await testSealedUnit(JOBS));
        const result = await loaded.run(SCRAPE);
        assertEquals(result.httpStatus, 200, JSON.stringify(answer));
        assertEquals(result.usage.credits, { default: 2 });
        assertEquals(seen.length, 3);
        // the read after it waits a minute, not the usual cadence
        assertEquals(slept, [30_000, 60_000]);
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
    assertEquals(result.usage.credits, { default: 2 });
    assertEquals(
        logged.filter(({ level }) => level === "warn"),
        [{ level: "warn", fields: { requested: 50, granted: 40 } }],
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

Deno.test("mapsdataai#jobs: billed rows without a file are an error, never a charge", async () => {
    const { result } = await runJob("synthetic-job-export-failed");

    assertEquals(result.httpStatus, 500);
    assertEquals(result.providerHttpStatus, 200);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    // the WHOLE output: the job itself is not in it
    const error = {
        code: "export_unavailable",
        message: "The result file could not be saved.",
    };
    assertEquals(result.output, { ...error, raw: { error } });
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
        credits: { default: 2 },
        evidence: { RESULT: 2 },
    });
    assertEquals(stopped.output, {
        ...DELIVERED,
        status: "cancelled",
        stop_reason: "user_cancel",
    });
});

/** The job as `synthetic-job-stopped` ends it, with `changes`. */
const ended = async (changes: Record<string, unknown>): Promise<Answer> => {
    const { calls } = await chain("synthetic-job-stopped");
    return {
        status: 200,
        body: { ...calls[calls.length - 1].res.body as object, ...changes },
    };
};

/** Start a scrape, stop it, and say what the stop answered and did. */
const stopAfter = async (answers: Answer[]) => {
    const { engine, seen, slept, allowed } = fake([
        { status: 202, body: { id: "JOB1", status: "queued" } },
        ...answers,
    ]);
    const loaded = await engine.load(await testSealedUnit(JOBS));
    const started = await loaded.start(SCRAPE);
    assert(started.kind === "RUNNING");
    return {
        stopped: await loaded.stop(SCRAPE, started.state),
        seen: seen.slice(1),
        slept,
        allowed: allowed.slice(1),
    };
};
const CANCEL = "POST /api/v1/jobs/JOB1/cancel";
const READ = "GET /api/v1/jobs/JOB1";
const CANCELLING: Answer = {
    status: 200,
    body: { id: "JOB1", status: "cancelling", email_count: 0 },
};

Deno.test("mapsdataai#jobs: a stop that delivered no email bills 0", async () => {
    const { stopped } = await stopAfter([
        CANCELLING,
        await ended({
            lead_count: 0,
            email_count: 0,
            downloads: {},
            download_urls: null,
        }),
    ]);
    assert(stopped.kind === "COMPLETED");
    assertEquals(stopped.httpStatus, 200);
    assertEquals(stopped.usage, { credits: {}, evidence: { RESULT: 0 } });
});

Deno.test("mapsdataai#jobs: a stopped job that failed, or lost its file, bills 0", async () => {
    for (
        const [changes, code, message] of [
            [
                { status: "failed", error_message: "Lost." },
                "job_failed",
                "Lost.",
            ],
            [
                { downloads: { csv: false } },
                "export_unavailable",
                "MapsData ended the job without a result file",
            ],
            [
                { export_error: "Not saved." },
                "export_unavailable",
                "Not saved.",
            ],
        ] as const
    ) {
        const { stopped } = await stopAfter([CANCELLING, await ended(changes)]);
        assert(stopped.kind === "COMPLETED", message);
        assertEquals(stopped.httpStatus, 500, message);
        assertEquals(stopped.usage, { credits: {}, evidence: {} }, message);
        // the WHOLE output: the job itself is not in it
        const error = { code, message };
        assertEquals(stopped.output, { ...error, raw: { error } });
    }
});

Deno.test("mapsdataai#jobs: an export MapsData says failed bills 0, whatever its file flag", async () => {
    const { engine } = fake([
        { status: 202, body: { id: "JOB1", status: "queued" } },
        await ended({ status: "completed", export_error: "Not saved." }),
    ]);
    const loaded = await engine.load(await testSealedUnit(JOBS));
    const result = await loaded.run(SCRAPE);
    assertEquals(result.httpStatus, 500);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(
        (result.output as { code: string }).code,
        "export_unavailable",
    );
});

Deno.test("mapsdataai#jobs: a stop reads on through lost calls and a link not signed yet", async () => {
    const done = await ended({});
    const { stopped, seen, slept, allowed } = await stopAfter([
        "lost", // the cancel: the next round sends it again
        "lost",
        { status: 503, body: {} }, // not taken: so does the next
        { status: 503, body: {} },
        CANCELLING, // taken: never sent again
        "lost",
        await ended({ download_urls: null }),
        done,
    ]);
    assert(stopped.kind === "COMPLETED");
    assertEquals(stopped.usage.credits, { default: 2 });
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

    // 409: the job had already ended, so it settles on the first read
    const late = await stopAfter([
        {
            status: 409,
            body: { error: { code: "job_not_cancellable", message: "Done." } },
        },
        await ended({ status: "completed" }),
    ]);
    assert(late.stopped.kind === "COMPLETED");
    assertEquals(late.stopped.usage.credits, { default: 2 });
    assertEquals(late.seen, [CANCEL, READ]);
});

Deno.test("mapsdataai#jobs: every stop round reads the job, the last included, even when no cancel gets through", async () => {
    const done = await ended({ status: "completed" });
    for (const cancel of ["lost", { status: 429, body: {} }] as Answer[]) {
        const first = await stopAfter([cancel, done]);
        assert(first.stopped.kind === "COMPLETED");
        assertEquals(first.stopped.usage.credits, { default: 2 });
        assertEquals(first.seen, [CANCEL, READ]);

        // 23 rounds find it running, the 24th and last finds it ended
        const last = await stopAfter([
            ...Array.from({ length: 23 }, () => [cancel, CANCELLING]).flat(),
            cancel,
            done,
        ]);
        assert(last.stopped.kind === "COMPLETED");
        assertEquals(last.stopped.usage.credits, { default: 2 });
        assertEquals(last.seen, Array(24).fill([CANCEL, READ]).flat());
        assertEquals(last.slept, Array(23).fill(5_000));
    }
});

Deno.test("mapsdataai#jobs: a job still running after the last stop read is UNRESOLVED, never settled at nothing", async () => {
    for (const answer of [CANCELLING, "lost"] as Answer[]) {
        const { stopped, seen, slept } = await stopAfter([answer]);
        assertEquals(stopped.kind, "UNRESOLVED");
        // 24 rounds, inside the engine's 120 s sleep budget
        assertEquals(slept, Array(23).fill(5_000));
        // a cancel taken at once is one call, one never taken is 24
        assertEquals(seen.length, answer === "lost" ? 48 : 25);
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
    const accepted = { status: 202, body: { id: "JOB1", status: "queued" } };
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
                [JOBS, SCRAPE, [accepted]],
                ...LOOKUPS.map(([id, input]) => [id, input, []]),
            ] as [string, RunInput, Answer[]][]
        ) {
            const { engine, logged } = fake([
                ...answers,
                { status, body: refusal(code) },
            ]);
            const loaded = await engine.load(await testSealedUnit(id));
            const result = await loaded.run(input);
            assertEquals(result.httpStatus, status);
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

    // a full queue is the caller's to retry: as MapsData sent it
    const full = refusal("queue_depth_exceeded");
    const { engine } = fake([{ status: 409, body: full }]);
    const loaded = await engine.load(await testSealedUnit(JOBS));
    const result = await loaded.run(SCRAPE);
    assertEquals(result.httpStatus, 409);
    assertEquals(result.output, {
        message: full.error.message,
        code: "queue_depth_exceeded",
        raw: full,
    });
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
    assertEquals(promised.credits, { default: 50 });

    const dry = await estimateEndpoint(unit, {
        body: { ...SCRAPE.body as object, dry_run: true },
    });
    assertEquals(dry.credits, {});

    // counting rows instead of emails does not raise the ceiling: the
    // vendor trims the delivered list to total_limit either way
    const rows = await estimateEndpoint(unit, {
        body: { ...SCRAPE.body as object, limit_basis: "rows" },
    });
    assertEquals(rows.credits, { default: 50 });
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
        { default: 50_000 },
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
    // client_id is deliberately not exposed (one shared workspace)
    await rejects({
        query: "Plumber",
        states: ["Texas"],
        total_limit: 10,
        client_id: "other",
    });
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
                list_name: "Ontario trades",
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

Deno.test("mapsdataai: every endpoint takes the same four countries", async () => {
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
        for (const country of ["us", "ca", "uk", "au"]) await of(country);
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
